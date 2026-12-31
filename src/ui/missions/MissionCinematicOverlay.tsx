'use client';

import React, { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  FastForward,
  MapPin,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import {
  PLAYABLE_STORY_MISSIONS,
  STORY_CHARACTER_PROFILES,
  evaluateMissionPrerequisites,
  getPlayableCampaignMission,
  resolveContextualDialogueLine,
} from '../../game/missions/StoryCampaignEngine';
import { TEN_STORY_CHAPTERS } from '../../game/missions/MissionDatabase';

export const MissionCinematicOverlay: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const campaign = useGameStore((s) => s.campaign);
  const skipCampaignIntroCinematic = useGameStore((s) => s.skipCampaignIntroCinematic);
  const selectCampaignDialogueChoice = useGameStore((s) => s.selectCampaignDialogueChoice);
  const retryActiveCampaignMission = useGameStore((s) => s.retryActiveCampaignMission);
  const abandonActiveCampaignMission = useGameStore((s) => s.abandonActiveCampaignMission);
  const dismissCampaignCompletionOverlay = useGameStore((s) => s.dismissCampaignCompletionOverlay);
  const dismissChapterTransition = useGameStore((s) => s.dismissChapterTransition);
  const startCampaignMission = useGameStore((s) => s.startCampaignMission);

  const session = campaign.activeSession;
  const activeMission = session ? getPlayableCampaignMission(session.missionId) : null;

  // Keyboard shortcut: Space / Enter / Escape skips intro cinematic
  useEffect(() => {
    if (screen !== 'playing') return;
    if (!session || session.status !== 'intro_cinematic') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        skipCampaignIntroCinematic();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, session, skipCampaignIntroCinematic]);

  if (screen !== 'playing') return null;

  // 1. CHAPTER TRANSITION OVERLAY (Takes precedence once mission completion screen is dismissed, or shown inline)
  if (
    campaign.pendingChapterTransition !== null &&
    (!session || session.status !== 'completed')
  ) {
    const chDef = TEN_STORY_CHAPTERS.find(
      (c) => c.chapterNumber === campaign.pendingChapterTransition
    );
    if (chDef) {
      return (
        <div
          data-testid="chapter-transition-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/94 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-amber-400/40 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-6 sm:p-8 shadow-2xl text-white">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-amber-300">
                <BookOpen className="w-4 h-4" />
                Chapter {chDef.chapterNumber} Unlocked
              </div>
              <button
                type="button"
                data-testid="dismiss-chapter-transition-btn"
                onClick={dismissChapterTransition}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                Skip
              </button>
            </div>

            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-2">
              {chDef.title}
            </h2>
            <p className="text-sm sm:text-base text-amber-200/90 font-medium mb-4">
              {chDef.subtitle}
            </p>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-5">
              {chDef.summary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  Primary Setting
                </div>
                <div className="text-xs sm:text-sm font-semibold text-cyan-200 flex items-center gap-1.5 capitalize">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {chDef.focusZoneId.replace(/_/g, ' ')}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  Featured Cast
                </div>
                <div className="text-xs text-slate-200 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                  <span className="truncate">{chDef.keyCharacters.join(', ')}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={dismissChapterTransition}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm py-3 px-5 transition cursor-pointer"
            >
              Continue Into Chapter {chDef.chapterNumber}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }
  }

  if (!session || !activeMission) return null;

  // 2. MISSION CINEMATIC INTRODUCTION (Skippable)
  if (session.status === 'intro_cinematic') {
    return (
      <div
        data-testid="mission-intro-cinematic"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 overflow-y-auto"
      >
        <div className="w-full max-w-2xl rounded-2xl border border-cyan-400/35 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-6 sm:p-8 shadow-2xl text-white">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-cyan-300">
              <Clapperboard className="w-4 h-4" />
              {activeMission.categoryLabel}
            </div>
            <button
              type="button"
              data-testid="skip-cinematic-btn"
              onClick={skipCampaignIntroCinematic}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              Skip Intro [Space]
            </button>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-1">
            {activeMission.cinematicIntro.headline}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-amber-300 mb-4">
            {activeMission.cinematicIntro.subtitle}
          </p>

          <div className="rounded-xl border border-white/10 bg-black/40 p-4 mb-5">
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed italic">
              “{activeMission.cinematicIntro.narration}”
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-6 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Region</div>
              <div className="font-semibold text-cyan-200 mt-0.5">{activeMission.regionLabel}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Characters</div>
              <div className="font-semibold text-white mt-0.5 truncate">
                {activeMission.requiredCharacters.join(', ')}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Reward</div>
              <div className="font-semibold text-emerald-300 mt-0.5">
                +${activeMission.rewards.cash.toLocaleString()} · +{activeMission.rewards.reputation} Rep
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-testid="begin-mission-btn"
              onClick={skipCampaignIntroCinematic}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm py-3 px-5 transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Begin Mission ({activeMission.objectives.length} Objectives)
            </button>
            <button
              type="button"
              onClick={abandonActiveCampaignMission}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 font-semibold text-xs py-3 px-4 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. INTERACTIVE BRANCHING DIALOGUE OVERLAY
  if (session.status === 'dialogue_choice' && session.activeDialogueNodeId) {
    const node = activeMission.dialogueNodes.find((n) => n.id === session.activeDialogueNodeId);
    if (node) {
      const resolvedLine = resolveContextualDialogueLine(node, campaign);
      const speakerProfile = STORY_CHARACTER_PROFILES.find((p) => p.id === node.speakerId);
      const speakerScore =
        node.speakerId !== 'phoenix'
          ? campaign.characterRelationships[node.speakerId] ?? 50
          : null;

      return (
        <div
          data-testid="mission-dialogue-overlay"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/88 p-3 sm:p-5 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-amber-400/35 bg-slate-950/96 p-5 sm:p-6 shadow-2xl text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-950 font-black text-sm shrink-0"
                  style={{ backgroundColor: speakerProfile?.accentColor ?? '#38bdf8' }}
                >
                  {node.speakerName.slice(0, 1)}
                </div>
                <div>
                  <div className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    {node.speakerName}
                    <span className="text-[11px] font-medium text-slate-400">
                      · {node.speakerRole}
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-300/90 font-semibold">
                    {activeMission.title}
                  </div>
                </div>
              </div>

              {speakerScore !== null && (
                <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-cyan-200">
                  {speakerProfile?.relationshipLabel ?? 'Standing'}: {speakerScore}%
                </div>
              )}
            </div>

            {session.lastDialogueResponse && (
              <div className="mb-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">
                <span className="font-semibold text-slate-100">
                  {session.lastDialogueResponse.speaker}:
                </span>{' '}
                “{session.lastDialogueResponse.line}”
              </div>
            )}

            <div className="rounded-xl border border-cyan-400/25 bg-slate-900/90 p-4 mb-4">
              <div className="flex items-start gap-2.5">
                <MessageSquare className="w-4 h-4 text-cyan-300 shrink-0 mt-1" />
                <p
                  data-testid="dialogue-resolved-line"
                  className="text-sm sm:text-base text-slate-100 leading-relaxed"
                >
                  “{resolvedLine}”
                </p>
              </div>
            </div>

            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Choose Phoenix Carter’s Response (Permanent Story Consequence)
            </div>
            <div className="space-y-2.5">
              {node.choices.map((choice, idx) => (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`dialogue-choice-${choice.id}`}
                  onClick={() => selectCampaignDialogueChoice(choice.id)}
                  className="w-full text-left rounded-xl border border-white/15 bg-white/5 hover:bg-cyan-500/15 hover:border-cyan-400/50 p-3.5 transition cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs sm:text-sm font-bold text-white group-hover:text-cyan-200">
                      {idx + 1}. {choice.label}
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-300 shrink-0 mt-0.5" />
                  </div>
                  <div className="text-[11px] text-amber-200/90 mt-1">
                    {choice.consequenceSummary}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }
  }

  // 4. MISSION COMPLETED SCREEN
  if (session.status === 'completed' && session.completionSummary) {
    const summary = session.completionSummary;
    const nextAvailableMission = PLAYABLE_STORY_MISSIONS.find(
      (m) =>
        m.category === 'main_story' &&
        !campaign.completedCampaignMissionIds.includes(m.id) &&
        evaluateMissionPrerequisites(m, campaign).unlocked
    );

    return (
      <div
        data-testid="mission-completed-overlay"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 overflow-y-auto"
      >
        <div className="w-full max-w-xl rounded-2xl border border-emerald-400/40 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-6 shadow-2xl text-white">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-emerald-300 mb-2">
            <CheckCircle2 className="w-4 h-4" />
            Mission Accomplished
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white mb-1">
            {activeMission.title}
          </h2>
          <p className="text-xs text-slate-400 mb-4">
            {activeMission.regionLabel} · {activeMission.categoryLabel}
          </p>

          {session.lastDialogueResponse && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 mb-4 text-xs sm:text-sm text-slate-200 italic">
              <span className="not-italic font-bold text-cyan-200">
                {session.lastDialogueResponse.speaker}:{' '}
              </span>
              “{session.lastDialogueResponse.line}”
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
              <div className="text-[10px] uppercase tracking-wider text-emerald-200">
                Cash Reward
              </div>
              <div className="text-lg font-black text-emerald-300 mt-0.5">
                {summary.duplicateRewardPrevented
                  ? '$0 (Replay)'
                  : `+$${summary.cashAwarded.toLocaleString()}`}
              </div>
            </div>
            <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-3">
              <div className="text-[10px] uppercase tracking-wider text-cyan-200">
                Reputation
              </div>
              <div className="text-lg font-black text-cyan-300 mt-0.5">
                {summary.duplicateRewardPrevented
                  ? '+0 (Replay)'
                  : `+${summary.reputationAwarded} Rep`}
              </div>
            </div>
          </div>

          {summary.duplicateRewardPrevented && (
            <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Replay completed — duplicate cash and reputation rewards were prevented.
            </div>
          )}

          {summary.consequencesApplied.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 mb-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Story Consequences Recorded
              </div>
              <ul className="space-y-1 text-xs text-slate-200">
                {summary.consequencesApplied.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Award className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.unlockedChapterNumber && (
            <div className="mb-4 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2.5 text-xs font-bold text-amber-200">
              Chapter {summary.unlockedChapterNumber} Unlocked! Dismiss to view the Chapter Transition.
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            {nextAvailableMission && !summary.unlockedChapterNumber && (
              <button
                type="button"
                data-testid="launch-next-mission-btn"
                onClick={() => startCampaignMission(nextAvailableMission.id, false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm py-3 px-4 transition cursor-pointer"
              >
                Next: {nextAvailableMission.title}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              data-testid="continue-free-roam-btn"
              onClick={dismissCampaignCompletionOverlay}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-white font-bold text-sm py-3 px-4 transition cursor-pointer"
            >
              Continue Free Roam
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. MISSION FAILED & RETRY SCREEN
  if (session.status === 'failed') {
    return (
      <div
        data-testid="mission-failed-overlay"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
      >
        <div className="w-full max-w-lg rounded-2xl border border-rose-500/45 bg-slate-950 p-6 shadow-2xl text-white">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-rose-400 mb-2">
            <AlertTriangle className="w-4 h-4" />
            Mission Failed
          </div>
          <h2 className="text-2xl font-black text-white mb-2">{activeMission.title}</h2>
          <p className="text-sm text-rose-200/90 mb-5">
            {session.failReason || 'Objective condition was not met.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-testid="retry-mission-btn"
              onClick={retryActiveCampaignMission}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm py-3 px-4 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retry Mission (Attempt #{session.attemptCount + 1})
            </button>
            <button
              type="button"
              data-testid="abandon-mission-btn"
              onClick={abandonActiveCampaignMission}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 font-semibold text-xs py-3 px-4 transition cursor-pointer"
            >
              Return to Free Roam
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
