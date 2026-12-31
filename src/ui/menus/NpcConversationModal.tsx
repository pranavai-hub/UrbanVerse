import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { getUrbanverseNpcEcosystem } from '../../game/npcs/urbanverseNpcEcosystem';
import {
  VICE_BAY_CITIZENS,
  VICE_BAY_DISTRICT_CITIZENS,
  REAL_ESTATE_ECONOMY_NPCS,
} from '../../game/npcs/NPCSystem';
import {
  ConversationMessageTurn,
  ProviderAvailabilityStatus,
} from '../../game/npcs/npcConversationEnginePhase95';
import { resolveNpcVoiceProfile } from '../../game/npcs/voiceActingLipSyncPhase96';

const STATUS_LABELS: Record<ProviderAvailabilityStatus, string> = {
  functional: 'Active',
  simulated: 'Local NLP',
  unavailable: 'Unavailable',
  awaiting_configuration: 'Local Fallback',
};

export const NpcConversationModal: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const activeConversationNpcId = useGameStore((s) => s.activeConversationNpcId);
  const setActiveConversationNpcId = useGameStore((s) => s.setActiveConversationNpcId);
  const setActiveDialogue = useGameStore((s) => s.setActiveDialogue);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const weather = useGameStore((s) => s.weather);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  const ecosystem = useMemo(() => getUrbanverseNpcEcosystem(), []);

  const citizen = useMemo(() => {
    const id = activeConversationNpcId ?? 'celeste_morgan';
    return (
      VICE_BAY_CITIZENS.find((c) => c.id === id) ??
      VICE_BAY_DISTRICT_CITIZENS.find((c) => c.id === id) ??
      REAL_ESTATE_ECONOMY_NPCS.find((c) => c.id === id) ?? {
        id: 'celeste_morgan',
        name: 'Celeste Morgan',
        occupation: 'Communications Specialist',
        settlementName: 'Vice Bay',
      }
    );
  }, [activeConversationNpcId]);

  const speakerId = citizen.id || 'celeste_morgan';
  const speakerName = citizen.name || 'Celeste Morgan';
  const occupation = citizen.occupation || 'Resident';
  const settlementName =
    'settlementName' in citizen && typeof citizen.settlementName === 'string'
      ? citizen.settlementName
      : 'Vice Bay';

  const [messages, setMessages] = useState<ConversationMessageTurn[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] =
    useState<ProviderAvailabilityStatus>('awaiting_configuration');
  const [emotionLabel, setEmotionLabel] = useState('calm');
  const [followUps, setFollowUps] = useState<string[]>([
    'How is your day going?',
    'Where is Marina Pier?',
    'How is the weather?',
  ]);

  const abortRef = useRef<AbortController | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const recognition = useMemo(
    () => ecosystem.getNpcRecognition(speakerId, 'phoenix_carter'),
    [ecosystem, speakerId, messages.length]
  );
  const voiceInfo = useMemo(() => ecosystem.voiceBridge95.probeStatus(), [ecosystem]);
  const voiceProfile = useMemo(
    () =>
      resolveNpcVoiceProfile(
        speakerId,
        ecosystem.personality93.getProfile(speakerId, occupation, settlementName)
      ),
    [ecosystem, speakerId, occupation, settlementName]
  );

  const handleRevealStory = () => {
    const rel = ecosystem.getExpandedRelationship(speakerId, 'phoenix_carter');
    const fam = rel?.familiarity ?? 15;
    ecosystem.lifeStories99.getOrCreateHistory(speakerId, speakerName, occupation, 'vice_bay_city');
    const snippet = ecosystem.lifeStories99.getDiscoverableSnippet(speakerId, fam);
    setMessages((prev) => [
      ...prev,
      {
        role: 'npc',
        speaker: speakerName,
        text: snippet,
        intent: 'relationship_people',
        source: 'local_nlp_fallback',
        timestampMs: Date.now(),
      },
    ]);
  };

  const handleGroupTurn = () => {
    const partnerId = speakerId === 'celeste_morgan' ? 'npc_maya_lin' : 'celeste_morgan';
    const partnerName = partnerId === 'celeste_morgan' ? 'Celeste Morgan' : 'Maya Lin';
    const partnerOcc =
      partnerId === 'celeste_morgan' ? 'Communications Specialist' : 'Marine Telemetry Architect';
    const session = ecosystem.dynamicConversations97.startSession({
      initiatedBy: 'npc',
      settlementId: 'vice_bay_city',
      topic: 'local_events',
      participants: [
        {
          actorId: speakerId,
          displayName: speakerName,
          occupation,
          personality: ecosystem.personality93.getProfile(speakerId, occupation, settlementName),
        },
        {
          actorId: partnerId,
          displayName: partnerName,
          occupation: partnerOcc,
          personality: ecosystem.personality93.getProfile(partnerId, partnerOcc, 'Vice Bay'),
        },
      ],
      gameHour: timeOfDay,
      maxTurns: 2,
    });
    const t1 = ecosystem.dynamicConversations97.advanceNextTurn(session.sessionId, {
      settlementName,
      weather,
      gameHour: timeOfDay,
    });
    const t2 = ecosystem.dynamicConversations97.advanceNextTurn(session.sessionId, {
      settlementName,
      weather,
      gameHour: timeOfDay,
    });
    const additions: ConversationMessageTurn[] = [];
    if (t1) {
      additions.push({
        role: 'npc',
        speaker: t1.speakerName,
        text: t1.text,
        intent: 'general_chat',
        source: 'local_nlp_fallback',
        timestampMs: Date.now(),
      });
    }
    if (t2) {
      additions.push({
        role: 'npc',
        speaker: t2.speakerName,
        text: t2.text,
        intent: 'general_chat',
        source: 'local_nlp_fallback',
        timestampMs: Date.now() + 1,
      });
    }
    if (additions.length > 0) {
      setMessages((prev) => [...prev, ...additions]);
    }
  };

  useEffect(() => {
    const greetingLine =
      activeDialogue?.line ||
      `Hey Phoenix, I'm ${speakerName}. What would you like to talk about around ${settlementName}?`;
    setMessages([
      {
        role: 'npc',
        speaker: speakerName,
        text: greetingLine,
        intent: 'greeting',
        source: 'local_nlp_fallback',
        timestampMs: Date.now(),
      },
    ]);
    return () => {
      abortRef.current?.abort();
      ecosystem.voiceBridge95.stop();
      ecosystem.performance96.interrupt();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speakerId]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMessage = async (rawText: string, mode: 'text' | 'voice' = 'text') => {
    const clean = rawText.trim();
    if (!clean || sending) return;

    setSending(true);
    setInputText('');
    setVoiceNote(null);

    const playerTurn: ConversationMessageTurn = {
      role: 'player',
      speaker: 'Phoenix Carter',
      text: clean,
      intent: 'general_chat',
      source: mode === 'voice' ? 'player_voice' : 'player_text',
      timestampMs: Date.now(),
    };
    const nextHistory = [...messages, playerTurn];
    setMessages(nextHistory);

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const reply = await ecosystem.conductPhase95Conversation({
        npcId: speakerId,
        speakerName,
        occupation,
        settlementName,
        currentActivity: 'socializing',
        weather,
        gameHour: timeOfDay,
        playerMessage: clean,
        history: nextHistory,
        inputMode: mode,
        signal: ctrl.signal,
      });

      if (ctrl.signal.aborted) return;

      setProviderStatus(reply.providerStatus);
      setEmotionLabel(reply.emotionLabel);
      setFollowUps(
        reply.suggestedFollowUps.length > 0
          ? reply.suggestedFollowUps
          : ['How is your day going?', 'Any good places nearby?']
      );

      const npcTurn: ConversationMessageTurn = {
        role: 'npc',
        speaker: speakerName,
        text: reply.reply,
        intent: reply.intent,
        source: reply.source === 'gemini_server' ? 'gemini_server' : 'local_nlp_fallback',
        timestampMs: Date.now(),
      };
      setMessages((prev) => [...prev, npcTurn]);
      setActiveDialogue({ speaker: speakerName, line: reply.reply });
      ecosystem.saveToLocalStorage();

      if (ttsEnabled) {
        ecosystem.voiceBridge95.speak(reply.reply, {
          pitch: reply.voicePitch,
          rate: reply.voiceRate,
        });
      }
    } finally {
      if (abortRef.current === ctrl) {
        setSending(false);
      }
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      ecosystem.voiceBridge95.stop();
      setIsListening(false);
      return;
    }
    if (!voiceInfo.hasSpeechRecognitionApi) {
      setVoiceNote('Microphone speech recognition is not supported in this browser — type below instead.');
      return;
    }
    setVoiceNote('Listening... speak briefly.');
    setIsListening(true);
    ecosystem.voiceBridge95.startPushToTalk(
      (transcript) => {
        setIsListening(false);
        setVoiceNote(null);
        void sendMessage(transcript, 'voice');
      },
      (msg) => {
        setIsListening(false);
        setVoiceNote(msg || 'Microphone access unavailable — text chat ready.');
      }
    );
  };

  const handleClose = () => {
    abortRef.current?.abort();
    ecosystem.voiceBridge95.stop();
    ecosystem.performance96.interrupt();
    setActiveModal('none');
  };

  return (
    <div
      className="w-full max-w-lg sm:max-w-[600px] max-h-[86vh] flex flex-col bg-slate-950/95 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-white"
      data-testid="npc-conversation-modal"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-900/90">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-bold text-base text-white truncate">
              {speakerName}
            </h2>
            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30">
              {recognition.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-400 mt-0.5">
            <span className="truncate max-w-[180px] sm:max-w-[260px]">{occupation}</span>
            <span className="shrink-0">· {settlementName} · Mood: <span className="text-emerald-300">{emotionLabel}</span></span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="npc-chat-tts-toggle"
            onClick={() => {
              if (ttsEnabled) ecosystem.voiceBridge95.stop();
              setTtsEnabled((v) => !v);
            }}
            aria-label={ttsEnabled ? 'Disable spoken replies' : 'Enable spoken replies'}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              ttsEnabled
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            data-testid="npc-chat-close-btn"
            onClick={handleClose}
            aria-label="Close conversation"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Honest Provider Status Bar */}
      <div
        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-1 px-4 py-1.5 text-[10px] font-mono-tabular bg-slate-900/60 border-b border-slate-800/80 text-slate-400"
        data-testid="npc-chat-status-bar"
      >
        <span className="whitespace-nowrap">
          Dialogue: <strong className="text-slate-200">{STATUS_LABELS[providerStatus]}</strong>
        </span>
        <span className="whitespace-nowrap">
          Mic STT:{' '}
          <strong className="text-slate-200">
            {voiceInfo.hasSpeechRecognitionApi ? 'Browser API' : 'Unavailable'}
          </strong>
        </span>
        <span className="whitespace-nowrap">
          Voice TTS:{' '}
          <strong className="text-slate-200">
            {voiceInfo.hasSpeechSynthesisApi ? 'Browser API' : 'Unavailable'}
          </strong>
        </span>
        <span className="whitespace-nowrap text-slate-400">
          Profile: <strong className="text-sky-300">{voiceProfile.vocalTone}</strong>
        </span>
      </div>

      {/* Message Thread */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 min-h-[200px] max-h-[42vh]">
        {messages.map((m, idx) => (
          <div
            key={`${m.timestampMs}-${idx}`}
            className={`flex ${m.role === 'player' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                m.role === 'player'
                  ? 'bg-sky-600/30 border border-sky-400/40 text-sky-50'
                  : 'bg-slate-800/90 border border-slate-700/80 text-slate-100'
              }`}
              data-testid={m.role === 'npc' ? 'npc-chat-reply-bubble' : 'npc-chat-player-bubble'}
            >
              <div className="text-[10px] font-mono-tabular text-slate-400 mb-0.5">
                {m.speaker}
                {m.role === 'npc' && (
                  <span className="ml-1.5 opacity-75">
                    ({m.source === 'gemini_server' ? 'Server AI' : 'Local NLP'})
                  </span>
                )}
              </div>
              <div>{m.text}</div>
            </div>
          </div>
        ))}
        <div ref={listEndRef} />
      </div>

      {/* Suggested Follow-Ups */}
      {followUps.length > 0 && (
        <div className="px-4 py-2 flex flex-wrap gap-1.5 border-t border-slate-800/60 bg-slate-900/40">
          {followUps.slice(0, 3).map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => void sendMessage(prompt, 'text')}
              className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-slate-200 cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {voiceNote && (
        <div className="px-4 py-1 text-[10px] text-amber-300 bg-amber-950/30 border-t border-amber-500/20">
          {voiceNote}
        </div>
      )}

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(inputText, 'text');
        }}
        className="flex items-center gap-2 p-3 border-t border-slate-800 bg-slate-900/95"
      >
        <button
          type="button"
          data-testid="npc-chat-mic-btn"
          onClick={handleToggleMic}
          aria-label={isListening ? 'Stop listening' : 'Push to talk'}
          className={`p-2 rounded-xl border cursor-pointer shrink-0 ${
            isListening
              ? 'bg-rose-600/30 border-rose-400 text-rose-200'
              : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={`Message ${speakerName}...`}
          maxLength={280}
          data-testid="npc-chat-input"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
        />

        {sending ? (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            aria-label="Cancel response"
            className="p-2 rounded-xl bg-amber-600/30 border border-amber-400/50 text-amber-200 cursor-pointer shrink-0"
          >
            <Square className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!inputText.trim()}
            data-testid="npc-chat-send-btn"
            aria-label="Send message"
            className="p-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        )}
      </form>

      <div className="px-4 pb-2 flex justify-between items-center gap-2 bg-slate-900/95 text-[10px] text-slate-500">
        <div className="flex items-center gap-2.5">
          <span>Memory saved locally</span>
          <button
            type="button"
            data-testid="npc-chat-story-btn"
            onClick={handleRevealStory}
            className="text-sky-300 hover:text-sky-200 cursor-pointer"
          >
            Life Story
          </button>
          <button
            type="button"
            data-testid="npc-chat-group-btn"
            onClick={handleGroupTurn}
            className="text-emerald-300 hover:text-emerald-200 cursor-pointer"
          >
            Group Turn
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveConversationNpcId(null);
            setActiveDialogue(null);
            handleClose();
          }}
          className="text-slate-400 hover:text-white cursor-pointer"
        >
          End Chat
        </button>
      </div>
    </div>
  );
};
