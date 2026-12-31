'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
  Radio,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { createLedgerEntry } from '../../game/economy/EconomyManager';
import {
  ABILITY_TREE_121,
  SKILL_DEFINITIONS_121,
  SkillActivityId121,
  xpRequiredForSkillLevel,
} from '../../game/systems121_130/characterSkillsPhase121';
import {
  RADIO_STATIONS_125,
  RadioEqPreset125,
} from '../../game/systems121_130/vehicleRadioPhase125';
import {
  GARAGE_WORKSHOPS_126,
  GarageCameraMode126,
  PaintFinish126,
  UPGRADE_BASE_COSTS_126,
  UpgradeKey126,
  WheelDesign126,
  computeVehicleUpgradeMultipliers126,
  estimateResaleValue126,
} from '../../game/systems121_130/vehicleCustomisationGaragePhase126';
import { getWorldExpansionPhase121To130 } from '../../game/systems121_130/worldExpansionPhase121To130';

// ============================================================================
// 1. CHARACTER SKILLS, ABILITIES & SKILL TREE MODAL (PHASE 121)
// ============================================================================
export const CharacterSkillsModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const activeCharacter = useGameStore((s) => s.activeCharacter);
  const [subTab, setSubTab] = useState<'skills' | 'tree' | 'history'>('skills');
  const [tick, setTick] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const exp = useMemo(() => {
    const inst = getWorldExpansionPhase121To130();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  if (!open) return null;
  void tick;

  const profile = exp.skills.getProfile(activeCharacter);
  const attrs = exp.skills.getComputedAttributes(activeCharacter);
  const npcGroups = exp.skills.getNpcSkillGroups();

  const bump = (msg?: string) => {
    exp.saveToLocalStorage();
    if (msg) setNotice(msg);
    setTick((t) => t + 1);
  };

  const handleTrain = (act: SkillActivityId121) => {
    const res = exp.skills.awardActivityXp(activeCharacter, act, { day: exp.getCurrentDay() });
    bump(res.reason);
  };

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Character Skills & Progression"
        data-testid="hud-skills-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl bg-[#0b101d] border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              {profile.displayName} — Level {profile.level}
            </h2>
            <p className="text-[11px] font-mono-tabular text-slate-400">
              Total XP: {profile.totalXp.toLocaleString()} · Skill Points: {profile.availableSkillPoints} · Fitness {attrs.fitnessRating}%
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Character Skills"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 px-4 py-2 border-b border-white/10 shrink-0">
          {([
            { id: 'skills', label: '15 Skills & Stats' },
            { id: 'tree', label: 'Ability Tree' },
            { id: 'history', label: 'History & NPCs' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`skills-tab-${t.id}`}
              onClick={() => setSubTab(t.id)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-display font-bold border cursor-pointer ${
                subTab === t.id
                  ? 'bg-amber-400 border-amber-200 text-slate-950'
                  : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mx-4 mt-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-xs text-amber-200 flex items-center justify-between gap-2 shrink-0">
            <span className="truncate">{notice}</span>
            <button type="button" aria-label="Dismiss notice" onClick={() => setNotice(null)} className="cursor-pointer shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {subTab === 'skills' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-950 border border-white/10 p-2">
                  <div className="text-slate-400">Vehicle Control</div>
                  <div className="font-mono-tabular font-bold text-sky-300">×{attrs.vehicleControl}</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-white/10 p-2">
                  <div className="text-slate-400">Endurance</div>
                  <div className="font-mono-tabular font-bold text-emerald-300">×{attrs.endurance}</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-white/10 p-2">
                  <div className="text-slate-400">Shop Discount</div>
                  <div className="font-mono-tabular font-bold text-amber-300">{attrs.socialDiscountPct.toFixed(1)}%</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-white/10 p-2">
                  <div className="text-slate-400">Repair Savings</div>
                  <div className="font-mono-tabular font-bold text-violet-300">{attrs.repairDiscountPct.toFixed(1)}%</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: 'driving_practice', label: 'Drive Practice' },
                  { id: 'education_lesson', label: 'Study Lesson' },
                  { id: 'sports_match', label: 'Play Sports' },
                  { id: 'tech_project', label: 'Tech Project' },
                  { id: 'business_task', label: 'Business Task' },
                ] as const).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    data-testid={`skills-train-${act.id}`}
                    onClick={() => handleTrain(act.id)}
                    className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[11px] font-bold text-sky-200 cursor-pointer"
                  >
                    + {act.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {SKILL_DEFINITIONS_121.map((def) => {
                  const node = profile.skills[def.id];
                  const nextReq = xpRequiredForSkillLevel(node.level);
                  const pct = Math.min(100, Math.round((node.xp / nextReq) * 100));
                  return (
                    <div key={def.id} className="rounded-lg bg-slate-950 border border-white/10 p-2.5 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">{def.label}</span>
                        <span className="font-mono-tabular text-amber-300">Lv.{node.level}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[10px] text-slate-400">{def.effectSummary}</div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {subTab === 'tree' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ABILITY_TREE_121.map((ab) => {
                const unlocked = profile.unlockedAbilityIds.includes(ab.id);
                const check = exp.skills.canUnlockAbility(activeCharacter, ab.id);
                return (
                  <div
                    key={ab.id}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      unlocked
                        ? 'bg-emerald-500/10 border-emerald-400/40'
                        : 'bg-slate-950 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-xs text-white flex items-center gap-1.5">
                        {unlocked ? <Sparkles className="w-3.5 h-3.5 text-emerald-300" /> : <Lock className="w-3.5 h-3.5 text-slate-500" />}
                        {ab.name}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-amber-300">{ab.skillPointCost} pt</span>
                    </div>
                    <p className="text-[11px] text-slate-300">{ab.description}</p>
                    <div className="text-[10px] text-sky-300 font-mono-tabular">
                      {ab.effectLabel} · Req: {ab.requiredSkill} Lv.{ab.requiredLevel}
                    </div>
                    {unlocked ? (
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                        <Check className="w-3 h-3" /> Unlocked
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!check.ok}
                        data-testid={`unlock-${ab.id}`}
                        onClick={() => {
                          const res = exp.skills.unlockAbility(activeCharacter, ab.id, exp.getCurrentDay());
                          bump(res.reason);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        {check.ok ? 'Unlock Ability' : check.reason}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {subTab === 'history' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-950 border border-white/10 p-3 space-y-2">
                <div className="text-xs font-display font-bold text-white">Development Log</div>
                {profile.history.slice(0, 8).map((h) => (
                  <div key={h.id} className="text-[11px] border-b border-white/5 pb-1.5 text-slate-300">
                    <div className="font-mono-tabular text-[10px] text-amber-300">Day {h.day} · +{h.xpAwarded} XP</div>
                    <div>{h.summary}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-slate-950 border border-white/10 p-3 space-y-2">
                <div className="text-xs font-display font-bold text-white">Aggregated NPC Proficiency</div>
                {npcGroups.map((g) => (
                  <div key={g.group} className="flex items-center justify-between text-[11px] border-b border-white/5 pb-1.5">
                    <div>
                      <div className="font-bold text-slate-200">{g.label}</div>
                      <div className="text-[10px] text-slate-400">{g.population.toLocaleString()} citizens · {g.primarySkill}</div>
                    </div>
                    <span className="font-mono-tabular font-bold text-cyan-300">{g.avgProficiency.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. VEHICLE RADIO & 20-STATION AUDIO PLAYER MODAL (PHASE 125)
// Uses a single controlled HTMLAudioElement for confirmed official tracks only.
// ============================================================================
export const VehicleRadioModal: React.FC<{
  open: boolean;
  inVehicle: boolean;
  onClose: () => void;
}> = ({ open, inVehicle, onClose }) => {
  const [tick, setTick] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const exp = useMemo(() => {
    const inst = getWorldExpansionPhase121To130();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  const state = exp.radio.getState();

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (state.enabled && state.station.hasRealAudioFile && state.station.audioUrl) {
      if (el.getAttribute('data-url') !== state.station.audioUrl) {
        el.src = state.station.audioUrl;
        el.setAttribute('data-url', state.station.audioUrl);
      }
      el.volume = exp.radio.computeEffectiveVolume(inVehicle);
      el.muted = state.muted;
      el.play().catch(() => {
        /* browser autoplay gesture guard — user can tap Play again */
      });
    } else {
      el.pause();
    }
  }, [state.enabled, state.activeStationId, state.volume, state.muted, inVehicle, exp, state.station.audioUrl, state.station.hasRealAudioFile]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  const refresh = () => {
    exp.saveToLocalStorage();
    setTick((t) => t + 1);
  };

  void tick;

  return (
    <>
      <audio ref={audioRef} loop preload="none" />
      {open && (
        <div
          className="fixed inset-0 z-50 pointer-events-auto flex items-end sm:items-center justify-center sm:justify-end sm:p-6 bg-slate-950/60 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <div
            role="dialog"
            aria-label="Vehicle Radio & Music Stations"
            data-testid="hud-radio-modal"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[400px] max-h-[84vh] rounded-t-2xl sm:rounded-2xl bg-[#090f1d] border border-cyan-400/35 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-white truncate">{state.station.name}</div>
                  <div className="text-[10px] font-mono-tabular text-cyan-300">{state.station.frequency} · {state.station.genre}</div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Vehicle Radio"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-white/10 bg-slate-950/70 space-y-2 shrink-0">
              <div className="text-xs font-bold text-white truncate">{state.station.trackTitle}</div>
              <div className="text-[10px] text-slate-400 truncate">
                Host: {state.station.host} · {state.station.programme} · {state.station.sourceNote}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous Station"
                    onClick={() => { exp.radio.prevStation(); refresh(); }}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    data-testid="radio-power-btn"
                    aria-label={state.enabled ? 'Pause Radio' : 'Play Radio'}
                    onClick={() => { exp.radio.togglePower(); refresh(); }}
                    className={`w-10 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                      state.enabled ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-white'
                    }`}
                  >
                    {state.enabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    aria-label="Next Station"
                    onClick={() => { exp.radio.nextStation(); refresh(); }}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-1 max-w-[170px]">
                  <button
                    type="button"
                    aria-label={state.muted ? 'Unmute Radio' : 'Mute Radio'}
                    onClick={() => { exp.radio.toggleMute(); refresh(); }}
                    className="w-7 h-7 rounded bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    {state.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                  <input
                    type="range"
                    aria-label="Radio volume"
                    min={0}
                    max={100}
                    value={Math.round(state.volume * 100)}
                    onChange={(e) => { exp.radio.setVolume(Number(e.target.value) / 100); refresh(); }}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1 pt-0.5">
                {(['flat', 'bass_boost', 'vocal_clear', 'night_cruise'] as RadioEqPreset125[]).map((eq) => (
                  <button
                    key={eq}
                    type="button"
                    onClick={() => { exp.radio.setEqPreset(eq); refresh(); }}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                      state.eqPreset === eq
                        ? 'bg-cyan-500/25 border-cyan-300 text-cyan-200'
                        : 'bg-slate-900 border-white/10 text-slate-400'
                    }`}
                  >
                    {eq.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {RADIO_STATIONS_125.map((st) => {
                const active = st.id === state.activeStationId;
                const fav = state.favouriteStationIds.includes(st.id);
                return (
                  <div
                    key={st.id}
                    className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 ${
                      active ? 'bg-cyan-500/15 border-cyan-400/60' : 'bg-slate-950 border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`radio-station-${st.id}`}
                      onClick={() => { exp.radio.selectStation(st.id); exp.radio.setEnabled(true); refresh(); }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.accentHex }} />
                        <span className="text-xs font-bold text-white truncate">{st.number}. {st.name}</span>
                        <span className="text-[9px] font-mono-tabular text-slate-400 shrink-0">{st.frequency}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {st.genre}{st.hasRealAudioFile ? ' · Official Audio' : ''}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Favourite ${st.name}`}
                      onClick={() => { exp.radio.toggleFavourite(st.id); refresh(); }}
                      className="p-1 cursor-pointer shrink-0"
                    >
                      <Star className={`w-3.5 h-3.5 ${fav ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
                    </button>
                  </div>
                );
              })}

              {state.bulletins.length > 0 && (
                <div className="pt-2 space-y-1">
                  <div className="text-[10px] font-display font-bold uppercase text-slate-400">Live World-Event Bulletins</div>
                  {state.bulletins.slice(0, 3).map((b) => (
                    <div key={b.id} className="rounded bg-slate-950 border border-white/10 px-2 py-1.5 text-[10px] text-slate-300">
                      <span className="text-amber-300 font-mono-tabular uppercase">{b.category} · D{b.day}: </span>
                      {b.headline}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// ============================================================================
// 3. GARAGE & VEHICLE CUSTOMISATION MODAL (PHASE 126)
// ============================================================================
const PAINT_SWATCHES = ['#0284c7', '#e11d48', '#0f766e', '#1e293b', '#f59e0b', '#6366f1', '#e2e8f0'];

export const GarageCustomisationModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const activeCharacter = useGameStore((s) => s.activeCharacter);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const [selectedId, setSelectedId] = useState('veh_apex_gt');
  const [cameraMode, setCameraMode] = useState<GarageCameraMode126>('full_view');
  const [tick, setTick] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const exp = useMemo(() => {
    const inst = getWorldExpansionPhase121To130();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  if (!open) return null;
  void tick;

  const vehicles = exp.garage.getVehicles();
  const veh = vehicles.find((v) => v.vehicleId === selectedId) ?? vehicles[0];
  const muls = computeVehicleUpgradeMultipliers126(veh);
  const discountPct = exp.skills.getComputedAttributes(activeCharacter).repairDiscountPct;

  const chargeAndRefresh = (cost: number, desc: string, okMsg: string) => {
    if (cost > 0) {
      const s = useGameStore.getState();
      if (s.bankBalance < cost) {
        setNotice(`Insufficient bank funds ($${cost} needed).`);
        return false;
      }
      const nextBank = s.bankBalance - cost;
      const entry = createLedgerEntry('Fuel & Maintenance', desc, -cost, s.credits + nextBank, s.timeOfDay);
      useGameStore.setState({ bankBalance: nextBank, financialLedger: [entry, ...s.financialLedger].slice(0, 40) });
    }
    exp.saveToLocalStorage();
    setNotice(okMsg);
    setTick((t) => t + 1);
    return true;
  };

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Garage & Vehicle Customisation"
        data-testid="hud-garage-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl bg-[#0b101d] border border-sky-400/35 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
              <Car className="w-4 h-4 text-sky-400" />
              Garage & Customisation Studio
            </h2>
            <p className="text-[11px] font-mono-tabular text-slate-400">
              Bank ${bankBalance.toLocaleString()} · {GARAGE_WORKSHOPS_126.length} Workshops · Skill Discount {discountPct.toFixed(0)}%
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Garage Customisation"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-3">
          {notice && (
            <div className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/35 text-xs text-sky-200">{notice}</div>
          )}

          <div className="flex flex-wrap gap-2">
            {vehicles.map((v) => (
              <button
                key={v.vehicleId}
                type="button"
                onClick={() => setSelectedId(v.vehicleId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  veh.vehicleId === v.vehicleId
                    ? 'bg-sky-500 border-sky-300 text-slate-950'
                    : 'bg-slate-900 border-white/10 text-slate-200'
                }`}
              >
                {v.customName} ({v.isElectric ? 'EV' : v.category})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Appearance Preview Card */}
            <div className="rounded-xl bg-slate-950 border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">{veh.customName}</span>
                <span className="font-mono-tabular text-slate-400">{veh.plateText} · {veh.conditionPct}% cond</span>
              </div>
              <div
                className="h-20 rounded-xl border border-white/15 flex flex-col items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${veh.primaryColorHex} 0%, ${veh.secondaryColorHex} 100%)` }}
              >
                <span className="px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono-tabular text-white uppercase">
                  {veh.finish} · {veh.wrapStyle.replace('_', ' ')} · {cameraMode.replace('_', ' ')}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(['full_view', 'front', 'rear', 'side', 'wheels', 'interior', 'dashboard'] as GarageCameraMode126[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCameraMode(m)}
                    className={`px-2 py-0.5 rounded text-[9px] font-mono-tabular border cursor-pointer ${
                      cameraMode === m ? 'bg-sky-500/30 border-sky-300 text-sky-100' : 'bg-slate-900 border-white/10 text-slate-400'
                    }`}
                  >
                    {m.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {PAINT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Paint ${hex}`}
                    onClick={() => {
                      const res = exp.garage.applyAppearance(veh.vehicleId, { primaryColorHex: hex });
                      chargeAndRefresh(res.cost, `Paint ${veh.customName}`, res.reason);
                    }}
                    className="w-6 h-6 rounded-full border border-white/40 cursor-pointer"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['gloss', 'metallic', 'matte', 'pearl'] as PaintFinish126[]).map((fin) => (
                  <button
                    key={fin}
                    type="button"
                    onClick={() => {
                      const res = exp.garage.applyAppearance(veh.vehicleId, { finish: fin });
                      chargeAndRefresh(res.cost, `Finish ${fin} on ${veh.customName}`, res.reason);
                    }}
                    className="px-2 py-1 rounded bg-slate-900 border border-white/10 text-[10px] text-slate-200 cursor-pointer capitalize"
                  >
                    {fin}
                  </button>
                ))}
                {(['stock', 'sport_5spoke', 'mesh_alloy', 'aero_ev'] as WheelDesign126[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      const res = exp.garage.applyAppearance(veh.vehicleId, { wheelDesign: w });
                      chargeAndRefresh(res.cost, `Wheels ${w} on ${veh.customName}`, res.reason);
                    }}
                    className="px-2 py-1 rounded bg-slate-900 border border-white/10 text-[10px] text-slate-200 cursor-pointer"
                  >
                    {w.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-mono-tabular text-emerald-300">
                  Est. Resale: ${estimateResaleValue126(veh).toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const res = exp.garage.repairVehicle(veh.vehicleId, discountPct);
                    chargeAndRefresh(res.cost, `Repair ${veh.customName}`, res.reason);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  <Wrench className="w-3 h-3" /> Repair
                </button>
              </div>
            </div>

            {/* Performance Upgrades Card */}
            <div className="rounded-xl bg-slate-950 border border-white/10 p-3 space-y-2">
              <div className="text-xs font-bold text-white">Performance Upgrades (Live Physics Multipliers)</div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tabular">
                <div className="rounded bg-slate-900 p-1.5 text-center text-sky-300">SPD ×{muls.topSpeedMul}</div>
                <div className="rounded bg-slate-900 p-1.5 text-center text-emerald-300">ACC ×{muls.accelerationMul}</div>
                <div className="rounded bg-slate-900 p-1.5 text-center text-amber-300">BRK ×{muls.brakingMul}</div>
              </div>
              <div className="space-y-1.5">
                {(['engine', 'ev_motor', 'transmission', 'braking', 'suspension', 'steering', 'tyres'] as UpgradeKey126[])
                  .filter((k) => (veh.isElectric ? k !== 'engine' : k !== 'ev_motor'))
                  .map((k) => {
                    const lv = veh.upgrades[k];
                    const nextCost = Math.round(UPGRADE_BASE_COSTS_126[k] * (1 + lv * 0.45) * (1 - discountPct / 100));
                    return (
                      <div key={k} className="flex items-center justify-between text-xs bg-slate-900/70 rounded-lg px-2.5 py-1.5">
                        <div>
                          <div className="font-bold text-slate-100 capitalize">{k.replace('_', ' ')}</div>
                          <div className="text-[10px] font-mono-tabular text-slate-400">Stage {lv}/3</div>
                        </div>
                        <button
                          type="button"
                          disabled={lv >= 3}
                          data-testid={`garage-up-${k}`}
                          onClick={() => {
                            const res = exp.garage.installUpgrade(veh.vehicleId, k, discountPct);
                            if (res.ok) {
                              chargeAndRefresh(res.cost, `Upgrade ${k} on ${veh.customName}`, res.reason);
                              exp.skills.awardActivityXp(activeCharacter, 'garage_maintenance', { day: exp.getCurrentDay() });
                            } else {
                              setNotice(res.reason);
                            }
                          }}
                          className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed"
                        >
                          {lv >= 3 ? 'Max' : `+$${nextCost}`}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
