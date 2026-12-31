/**
 * PHASE 81 — Privacy-Conscious Microphone Voice Conversation Service Interface
 *
 * Clearly separates real browser capabilities from missing external services:
 * - Browser Speech Synthesis (`window.speechSynthesis`) works locally where supported.
 * - Browser Speech Recognition (`SpeechRecognition` / `webkitSpeechRecognition`) works
 *   only in supported browsers with explicit microphone permission granted by the user.
 * - Open-ended natural AI NPC dialogue generation REQUIRES an external LLM/STT/TTS backend
 *   endpoint or API credentials configured server-side. Without one, this service explicitly
 *   reports `missing_external_llm_credentials` and never fabricates fake AI responses.
 */

export type VoiceServiceStatus =
  | 'ready_with_provider'
  | 'browser_stt_and_tts_no_llm'
  | 'browser_tts_only_no_stt_or_llm'
  | 'unavailable_no_browser_speech_or_credentials';

export interface VoiceCapabilities {
  hasMicrophoneApi: boolean;
  hasSpeechRecognitionApi: boolean;
  hasSpeechSynthesisApi: boolean;
  hasExternalLlmEndpoint: boolean;
  isOnline: boolean;
  isSecureContext: boolean;
  permissionState: 'granted' | 'denied' | 'prompt' | 'unknown';
  status: VoiceServiceStatus;
  missingDependencies: string[];
}

export interface VoiceConversationTurn {
  role: 'player' | 'npc';
  text: string;
  timestampIso: string;
  source: 'stt' | 'text_fallback' | 'external_llm' | 'local_scripted';
}

export interface VoiceProviderAdapter {
  /** Calls an authorized server-side endpoint to generate an NPC reply from transcript + context. */
  generateReply: (params: {
    npcId: string;
    npcName: string;
    npcPersonalitySummary: string;
    transcript: string;
    history: VoiceConversationTurn[];
    signal: AbortSignal;
  }) => Promise<string>;
}

export interface VoiceControllerSnapshot {
  isListening: boolean;
  isSpeaking: boolean;
  isAwaitingReply: boolean;
  lastError: string | null;
  status: VoiceServiceStatus;
  turnCount: number;
  microphoneActive: boolean;
}

interface MinimalSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => MinimalSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function probeVoiceCapabilities(options?: {
  hasExternalLlmEndpoint?: boolean;
}): VoiceCapabilities {
  const isBrowser = typeof window !== 'undefined';
  const hasMicrophoneApi =
    isBrowser &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  const hasSpeechRecognitionApi = isBrowser && getSpeechRecognitionCtor() !== null;
  const hasSpeechSynthesisApi =
    isBrowser && 'speechSynthesis' in window && typeof window.speechSynthesis?.speak === 'function';
  const hasExternalLlmEndpoint = Boolean(options?.hasExternalLlmEndpoint);
  const isOnline =
    typeof navigator === 'undefined' || navigator.onLine !== false;
  const isSecureContext =
    isBrowser && typeof window.isSecureContext === 'boolean' ? window.isSecureContext : false;

  const missingDependencies: string[] = [];
  if (!hasSpeechRecognitionApi) {
    missingDependencies.push('Browser SpeechRecognition API (or server-side STT provider)');
  }
  if (!hasExternalLlmEndpoint) {
    missingDependencies.push('External LLM conversation endpoint & server-side API credentials');
  }
  if (!hasSpeechSynthesisApi) {
    missingDependencies.push('Browser speechSynthesis API (or server-side TTS provider)');
  }
  if (!hasMicrophoneApi) {
    missingDependencies.push('MediaDevices.getUserMedia microphone API');
  }

  let status: VoiceServiceStatus;
  if (hasExternalLlmEndpoint && (hasSpeechRecognitionApi || hasMicrophoneApi) && hasSpeechSynthesisApi) {
    status = 'ready_with_provider';
  } else if (hasSpeechRecognitionApi && hasSpeechSynthesisApi && !hasExternalLlmEndpoint) {
    status = 'browser_stt_and_tts_no_llm';
  } else if (hasSpeechSynthesisApi) {
    status = 'browser_tts_only_no_stt_or_llm';
  } else {
    status = 'unavailable_no_browser_speech_or_credentials';
  }

  return {
    hasMicrophoneApi,
    hasSpeechRecognitionApi,
    hasSpeechSynthesisApi,
    hasExternalLlmEndpoint,
    isOnline,
    isSecureContext,
    permissionState: 'unknown',
    status,
    missingDependencies,
  };
}

/**
 * Privacy-conscious controller: microphone is NEVER opened automatically on boot,
 * tracks active stream cleanup, supports instant interruption, and surfaces honest errors.
 */
export class VoiceConversationController {
  private readonly adapter: VoiceProviderAdapter | null;
  private recognition: MinimalSpeechRecognition | null = null;
  private activeStream: MediaStream | null = null;
  private activeAbort: AbortController | null = null;
  private history: VoiceConversationTurn[] = [];
  private isListening = false;
  private isSpeaking = false;
  private isAwaitingReply = false;
  private lastError: string | null = null;

  constructor(adapter: VoiceProviderAdapter | null = null) {
    this.adapter = adapter;
  }

  public getCapabilities(): VoiceCapabilities {
    return probeVoiceCapabilities({
      hasExternalLlmEndpoint: this.adapter !== null,
    });
  }

  public getSnapshot(): VoiceControllerSnapshot {
    const caps = this.getCapabilities();
    return {
      isListening: this.isListening,
      isSpeaking: this.isSpeaking,
      isAwaitingReply: this.isAwaitingReply,
      lastError: this.lastError,
      status: caps.status,
      turnCount: this.history.length,
      microphoneActive: this.activeStream !== null,
    };
  }

  public getHistory(): VoiceConversationTurn[] {
    return [...this.history];
  }

  /** Requests explicit user microphone permission only when player triggers push-to-talk. */
  public async requestMicrophonePermission(): Promise<'granted' | 'denied' | 'unavailable'> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.lastError = 'Microphone API unavailable in this environment.';
      return 'unavailable';
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Release immediately after permission check so mic indicator never stays on unexpectedly
      for (const track of stream.getTracks()) {
        track.stop();
      }
      this.lastError = null;
      return 'granted';
    } catch {
      this.lastError = 'Microphone permission was denied or unavailable.';
      return 'denied';
    }
  }

  public startListeningOnce(params: {
    lang?: string;
    onTranscript: (text: string) => void;
    onError?: (reason: string) => void;
  }): boolean {
    this.interrupt();
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      this.lastError = 'Speech recognition is not supported by this browser.';
      params.onError?.(this.lastError);
      return false;
    }

    try {
      const rec = new Ctor();
      rec.lang = params.lang || 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim() ?? '';
        this.isListening = false;
        if (transcript) {
          this.history.push({
            role: 'player',
            text: transcript,
            timestampIso: new Date().toISOString(),
            source: 'stt',
          });
          params.onTranscript(transcript);
        }
      };
      rec.onerror = (ev) => {
        this.isListening = false;
        this.lastError = `Speech recognition error: ${ev?.error || 'unknown'}`;
        params.onError?.(this.lastError);
      };
      rec.onend = () => {
        this.isListening = false;
      };
      this.recognition = rec;
      this.isListening = true;
      this.lastError = null;
      rec.start();
      return true;
    } catch {
      this.isListening = false;
      this.lastError = 'Failed to start speech recognition session.';
      params.onError?.(this.lastError);
      return false;
    }
  }

  public async sendTranscriptToProvider(params: {
    npcId: string;
    npcName: string;
    npcPersonalitySummary: string;
    transcript: string;
    timeoutMs?: number;
  }): Promise<{ ok: boolean; reply: string | null; reason?: string }> {
    if (!this.adapter) {
      const reason = 'External AI conversation provider is not configured (missing credentials/endpoint).';
      this.lastError = reason;
      return { ok: false, reply: null, reason };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const reason = 'Network offline — cannot contact AI voice provider.';
      this.lastError = reason;
      return { ok: false, reply: null, reason };
    }

    this.activeAbort?.abort();
    const controller = new AbortController();
    this.activeAbort = controller;
    this.isAwaitingReply = true;
    const timeout = setTimeout(() => controller.abort(), params.timeoutMs ?? 12000);

    try {
      const reply = await this.adapter.generateReply({
        npcId: params.npcId,
        npcName: params.npcName,
        npcPersonalitySummary: params.npcPersonalitySummary,
        transcript: params.transcript,
        history: [...this.history],
        signal: controller.signal,
      });
      this.history.push({
        role: 'npc',
        text: reply,
        timestampIso: new Date().toISOString(),
        source: 'external_llm',
      });
      this.lastError = null;
      return { ok: true, reply };
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const reason = isAbort
        ? 'Voice conversation request interrupted or timed out.'
        : 'AI voice provider request failed.';
      this.lastError = reason;
      return { ok: false, reply: null, reason };
    } finally {
      clearTimeout(timeout);
      this.isAwaitingReply = false;
      if (this.activeAbort === controller) {
        this.activeAbort = null;
      }
    }
  }

  public speakText(
    text: string,
    opts?: { pitch?: number; rate?: number; muted?: boolean; onEnd?: () => void }
  ): boolean {
    if (opts?.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = Math.max(0.6, Math.min(1.4, opts?.pitch ?? 1.0));
      utterance.rate = Math.max(0.75, Math.min(1.25, opts?.rate ?? 1.0));
      utterance.onend = () => {
        this.isSpeaking = false;
        opts?.onEnd?.();
      };
      utterance.onerror = () => {
        this.isSpeaking = false;
        opts?.onEnd?.();
      };
      this.isSpeaking = true;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      this.isSpeaking = false;
      opts?.onEnd?.();
      return false;
    }
  }

  /** Immediately interrupts listening, network replies, and speech output. */
  public interrupt(): void {
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // ignore abort races
      }
      this.recognition = null;
    }
    this.isListening = false;

    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    this.isAwaitingReply = false;

    if (this.activeStream) {
      for (const track of this.activeStream.getTracks()) {
        track.stop();
      }
      this.activeStream = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.isSpeaking = false;
  }

  public clearHistory(): void {
    this.history = [];
  }

  public dispose(): void {
    this.interrupt();
    this.clearHistory();
  }
}
