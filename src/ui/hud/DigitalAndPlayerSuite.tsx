'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  CheckCircle2,
  Compass,
  HeartPulse,
  MessageSquare,
  Newspaper,
  PhoneCall,
  Radio,
  Search,
  Send,
  Shield,
  Signal,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { createLedgerEntry } from '../../game/economy/EconomyManager';
import { getWorldEcosystemPhase116To120 } from '../../game/economy/worldEcosystemPhase116To120';
import {
  PLAYABLE_CHARACTER_PROFILES_119,
  buildContextInteractions119,
  canSwitchCharacter119,
} from '../../game/economy/characterWheelPhase119';
import {
  CONTAINER_CAPACITY_120,
  InventoryCategory120,
  StorageContainer120,
} from '../../game/economy/playerInventoryPhase120';

type PhoneApp = 'home' | 'messages' | 'calls' | 'news' | 'plans';

const INV_CATEGORIES: Array<InventoryCategory120 | 'All'> = [
  'All',
  'Personal',
  'Clothing',
  'Devices',
  'Food & Drink',
  'Medical',
  'Tools',
  'Documents',
  'Collectibles',
];

function applyBankDelta(deltaBank: number, category: Parameters<typeof createLedgerEntry>[0], desc: string) {
  const s = useGameStore.getState();
  const nextBank = Math.max(0, Math.round(s.bankBalance + deltaBank));
  const entry = createLedgerEntry(category, desc, Math.round(deltaBank), s.credits + nextBank, s.timeOfDay);
  useGameStore.setState({
    bankBalance: nextBank,
    financialLedger: [entry, ...s.financialLedger].slice(0, 40),
  });
}

// ============================================================================
// 1. SMARTPHONE OVERLAY (PHASE 116 + LIVE PHASE 117 NEWS/RADIO)
// ============================================================================
export const SmartphoneHudModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenInventory: () => void;
  onOpenMedical: () => void;
  onOpenWheel: () => void;
}> = ({ open, onClose, onOpenInventory, onOpenMedical, onOpenWheel }) => {
  const currentDistrict = useGameStore((s) => s.currentDistrict);
  const weather = useGameStore((s) => s.weather);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const credits = useGameStore((s) => s.credits);

  const [app, setApp] = useState<PhoneApp>('home');
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const eco = useMemo(() => {
    const inst = getWorldEcosystemPhase116To120();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  void tick;

  const signal = eco.telecom.computeSignalState(currentDistrict, weather);
  const messages = eco.telecom.getMessages();
  const calls = eco.telecom.getCalls();
  const plans = eco.telecom.getPlans();
  const activePlan = eco.telecom.getActivePlan();
  const articles = eco.media.getArticles();
  const radioStations = eco.media.getRadioStations();
  const activeRadio = eco.media.getActiveRadio();
  const clockStr = `${String(Math.floor(((timeOfDay % 24) + 24) % 24)).padStart(2, '0')}:${String(Math.floor((((timeOfDay % 24) + 24) % 1) * 60)).padStart(2, '0')}`;

  const bump = (msg?: string) => {
    eco.saveToLocalStorage();
    if (msg) setToast(msg);
    setTick((t) => t + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-end sm:items-center justify-center sm:justify-end sm:p-6 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="ViceWave 5G Smartphone"
        data-testid="hud-phone-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[340px] max-h-[86vh] sm:max-h-[600px] rounded-t-3xl sm:rounded-3xl bg-[#070c18] border border-sky-400/35 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Status bar */}
        <div className="px-4 py-2 bg-slate-950 border-b border-white/10 flex items-center justify-between text-[10px] font-mono-tabular text-slate-200 shrink-0">
          <span className="font-bold">{clockStr}</span>
          <span className="flex items-center gap-1.5 text-sky-300">
            <Signal className="w-3 h-3" />
            {signal.generation} · {signal.signalPct}%
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smartphone"
            className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* App Nav */}
        <div className="px-3 py-2 bg-slate-900/70 border-b border-white/10 flex gap-1 overflow-x-auto shrink-0">
          {(
            [
              { id: 'home', label: 'Home' },
              { id: 'messages', label: 'Msgs' },
              { id: 'calls', label: 'Calls' },
              { id: 'news', label: 'News' },
              { id: 'plans', label: '5G Plans' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`phone-tab-${tab.id}`}
              onClick={() => setApp(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-display font-bold shrink-0 cursor-pointer ${
                app === tab.id ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {toast && (
          <div className="mx-3 mt-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[10px] text-emerald-200 flex items-center justify-between gap-2">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} className="cursor-pointer"><X className="w-3 h-3" /></button>
          </div>
        )}

        <div className="p-3.5 overflow-y-auto flex-1 space-y-3 text-xs">
          {app === 'home' && (
            <>
              <div className="rounded-xl bg-gradient-to-br from-sky-900/45 to-slate-900 border border-sky-400/25 p-3">
                <div className="text-[10px] text-sky-300 uppercase font-mono-tabular">{currentDistrict} · {weather.replace('_', ' ')}</div>
                <div className="text-lg font-display font-black text-white mt-0.5">${(credits + bankBalance).toLocaleString()}</div>
                <div className="text-[10px] text-slate-300 font-mono-tabular">Bank ${bankBalance.toLocaleString()} · Cash ${credits.toLocaleString()}</div>
                <div className="text-[10px] text-emerald-300 mt-1 flex items-center gap-1">
                  <Wifi className="w-3 h-3" /> {activePlan.providerName} — {activePlan.planName}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => setApp('messages')} className="rounded-xl bg-slate-900 border border-white/10 hover:border-sky-400/50 p-2.5 flex flex-col items-center gap-1 cursor-pointer">
                  <MessageSquare className="w-4 h-4 text-sky-400" />
                  <span className="text-[10px] font-semibold text-white">Messages</span>
                </button>
                <button type="button" onClick={() => setApp('news')} className="rounded-xl bg-slate-900 border border-white/10 hover:border-amber-400/50 p-2.5 flex flex-col items-center gap-1 cursor-pointer">
                  <Newspaper className="w-4 h-4 text-amber-300" />
                  <span className="text-[10px] font-semibold text-white">News & FM</span>
                </button>
                <button type="button" onClick={() => setApp('calls')} className="rounded-xl bg-slate-900 border border-white/10 hover:border-emerald-400/50 p-2.5 flex flex-col items-center gap-1 cursor-pointer">
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span className="text-[10px] font-semibold text-white">Calls</span>
                </button>
                <button type="button" onClick={() => { onClose(); onOpenMedical(); }} className="rounded-xl bg-slate-900 border border-white/10 hover:border-rose-400/50 p-2.5 flex flex-col items-center gap-1 cursor-pointer">
                  <HeartPulse className="w-4 h-4 text-rose-400" />
                  <span className="text-[10px] font-semibold text-white">Medical</span>
                </button>
                <button type="button" onClick={() => { onClose(); onOpenInventory(); }} className="rounded-xl bg-slate-900 border border-white/10 hover:border-violet-400/50 p-2.5 flex flex-col items-center gap-1 cursor-pointer">
                  <Backpack className="w-4 h-4 text-violet-300" />
                  <span className="text-[10px] font-semibold text-white">Inventory</span>
                </button>
                <button type="button" onClick={() => { onClose(); onOpenWheel(); }} className="rounded-xl bg-slate-900 border border-white/10 hover:border-cyan-400/50 p-2.5 flex flex-col items-center gap-1 cursor-pointer">
                  <Users className="w-4 h-4 text-cyan-300" />
                  <span className="text-[10px] font-semibold text-white">Characters</span>
                </button>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-white/10 p-2.5">
                <div className="text-[10px] text-amber-300 font-bold uppercase flex items-center gap-1">
                  <Radio className="w-3 h-3" /> {activeRadio.name} ({activeRadio.frequency})
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">{activeRadio.currentProgram} — {activeRadio.host}</div>
              </div>
            </>
          )}

          {app === 'messages' && (
            <div className="space-y-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  eco.telecom.sendMessage('You', 'Outbound', draft.trim(), clockStr);
                  setDraft('');
                  bump('Message sent via ViceWave 5G.');
                }}
                className="flex gap-1.5"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Text Celeste or Vice Bay Desk..."
                  className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-sky-400"
                />
                <button type="submit" className="px-2.5 rounded-lg bg-sky-500 text-slate-950 font-bold cursor-pointer">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
              {messages.slice(0, 8).map((m) => (
                <div key={m.id} className="rounded-lg bg-slate-900 border border-white/10 p-2">
                  <div className="flex justify-between text-[10px]">
                    <span className="font-bold text-white">{m.from}</span>
                    <span className="text-slate-400">{m.timeLabel}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{m.text}</div>
                </div>
              ))}
            </div>
          )}

          {app === 'calls' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {['Celeste Morgan', 'Hospital Desk', 'City Hall'].map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      eco.telecom.logCall(name, 'outgoing', clockStr);
                      bump(`Simulated call placed to ${name}.`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    Call {name}
                  </button>
                ))}
              </div>
              {calls.slice(0, 8).map((c) => (
                <div key={c.id} className="rounded-lg bg-slate-900 border border-white/10 p-2 flex justify-between items-center text-[11px]">
                  <div>
                    <div className="font-semibold text-white">{c.contactName}</div>
                    <div className="text-[10px] text-slate-400 capitalize">{c.direction} · {c.durationSec}s</div>
                  </div>
                  <span className="text-[10px] text-slate-400">{c.timeLabel}</span>
                </div>
              ))}
            </div>
          )}

          {app === 'news' && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="text-[10px] uppercase font-bold text-amber-300">Radio Tuner</div>
                <div className="flex flex-wrap gap-1">
                  {radioStations.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        eco.media.setActiveRadio(st.id);
                        bump(`Tuned to ${st.name} (${st.frequency}).`);
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                        activeRadio.id === st.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {st.frequency}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[10px] uppercase font-bold text-sky-300">Vice Bay Headlines</div>
                {articles.slice(0, 6).map((a) => (
                  <div key={a.articleId} className="rounded-lg bg-slate-900 border border-white/10 p-2">
                    <div className="text-[9px] text-sky-300 uppercase">{a.source} · {a.category}</div>
                    <div className="text-[11px] font-bold text-white">{a.headline}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{a.summary}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {app === 'plans' && (
            <div className="space-y-2">
              {plans.map((p) => {
                const isActive = p.id === activePlan.id;
                return (
                  <div key={p.id} className={`rounded-xl border p-2.5 space-y-1 ${isActive ? 'bg-sky-500/15 border-sky-400/50' : 'bg-slate-900 border-white/10'}`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">{p.planName}</span>
                      <span className="text-[10px] font-mono-tabular text-emerald-300">${p.pricePerTerm}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{p.providerName} · {p.speedMbps} Mbps · {p.coveragePct}% coverage</div>
                    {isActive ? (
                      <div className="text-[10px] text-sky-300 font-bold flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Active Plan</div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const res = eco.telecom.subscribePlan(p.id, bankBalance);
                          if (res.ok) applyBankDelta(-res.fee, 'Civic Service', `${p.providerName} ${p.planName}`);
                          bump(res.message);
                        }}
                        className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[10px] cursor-pointer"
                      >
                        Switch Plan
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. CHARACTER SELECTION & INTERACTION WHEEL (PHASE 119)
// ============================================================================
export const CharacterWheelModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenPhone: () => void;
  onOpenInventory: () => void;
  onOpenMedical: () => void;
}> = ({ open, onClose, onOpenPhone, onOpenInventory, onOpenMedical }) => {
  const activeCharacter = useGameStore((s) => s.activeCharacter);
  const currentDistrict = useGameStore((s) => s.currentDistrict);
  const inVehicle = useGameStore((s) => s.inVehicle);
  const nearbyShopName = useGameStore((s) => s.nearbyShopName);
  const interactionPrompt = useGameStore((s) => s.interactionPrompt);
  const insideBuildingName = useGameStore((s) => s.insideBuildingName);
  const wantedStatus = useGameStore((s) => s.wantedStatus);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === '1') {
        handleSwitch('phoenix');
      } else if (e.key === '2') {
        handleSwitch('celeste');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const handleSwitch = (target: 'phoenix' | 'celeste') => {
    const guard = canSwitchCharacter119({
      targetChar: target,
      currentChar: activeCharacter,
      isBusted: wantedStatus === 'busted',
    });
    if (!guard.ok) {
      setMsg(guard.reason);
      return;
    }
    const label = target === 'phoenix' ? 'Phoenix Carter' : 'Celeste Morgan';
    useGameStore.setState({
      activeCharacter: target,
      characterTransitionBanner: `SWITCHED TO ${label.toUpperCase()}`,
    });
    setMsg(`Active character switched to ${label}.`);
  };

  const contextActions = buildContextInteractions119({
    inVehicle,
    nearbyShopName,
    interactionPrompt,
    insideBuildingName,
  });

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Character Selection & Interaction Wheel"
        data-testid="hud-wheel-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-[#0b101d] border border-cyan-400/35 p-4 sm:p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-cyan-400" />
              Character & Interaction Wheel
            </h2>
            <p className="text-[11px] text-slate-400">Location: {currentDistrict} · Press 1 / 2 or tap a character</p>
          </div>
          <button type="button" aria-label="Close Character Wheel" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {msg && (
          <div className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-xs text-cyan-200">{msg}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PLAYABLE_CHARACTER_PROFILES_119.map((c, idx) => {
            const isActive = activeCharacter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`wheel-char-${c.id}`}
                onClick={() => handleSwitch(c.id)}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                  isActive
                    ? 'bg-sky-500/15 border-sky-400 shadow-lg'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-white">{idx + 1}. {c.name}</span>
                  {isActive && (
                    <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                      <UserCheck className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-sky-300">{c.role}</div>
                <div className="text-[10px] text-slate-400">{c.storySummary}</div>
                <div className="pt-1 flex flex-wrap gap-1">
                  {c.abilities.map((ab) => (
                    <span key={ab.name} className="px-1.5 py-0.5 rounded bg-slate-900 border border-white/10 text-[9px] text-slate-200 flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5 text-amber-300" /> {ab.name}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <div className="text-[10px] font-display font-bold uppercase tracking-wider text-slate-400 mb-2">Context Actions</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {contextActions.map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={!act.enabled}
                onClick={() => {
                  onClose();
                  if (act.id === 'phone') onOpenPhone();
                  else if (act.id === 'inventory') onOpenInventory();
                  else if (act.id === 'medical') onOpenMedical();
                  else if (act.id === 'talk') setActiveModal('npcs');
                  else if (act.id === 'inspect' && nearbyShopName) setActiveModal('shop');
                }}
                className="rounded-lg bg-slate-900 border border-white/10 hover:border-cyan-400/50 disabled:opacity-40 px-2.5 py-2 text-left cursor-pointer disabled:cursor-not-allowed"
              >
                <div className="text-[11px] font-bold text-white truncate">{act.label}</div>
                <div className="text-[9px] font-mono-tabular text-slate-400">{act.hint}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. PLAYER INVENTORY & EQUIPMENT MODAL (PHASE 120)
// ============================================================================
export const InventoryHudModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const purchasedItemIds = useGameStore((s) => s.purchasedItemIds);
  const playerHealth = useGameStore((s) => s.playerHealth);
  const bankBalance = useGameStore((s) => s.bankBalance);

  const [container, setContainer] = useState<StorageContainer120>('backpack');
  const [category, setCategory] = useState<InventoryCategory120 | 'All'>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('inv_smartphone');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const eco = useMemo(() => {
    const inst = getWorldEcosystemPhase116To120();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  useEffect(() => {
    if (!open) return;
    eco.inventory.syncExternalPurchasedItems(purchasedItemIds);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, eco, purchasedItemIds]);

  if (!open) return null;
  void tick;

  const items = eco.inventory.getItems({ container, category, query });
  const allItems = eco.inventory.getItems();
  const equipped = eco.inventory.getEquipped();
  const selected = allItems.find((i) => i.id === selectedId) ?? items[0] ?? null;

  const bump = (msg: string) => {
    eco.saveToLocalStorage();
    setFeedback(msg);
    setTick((t) => t + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Player Inventory & Equipment"
        data-testid="hud-inventory-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl bg-[#0b101d] border border-violet-400/35 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
              <Backpack className="w-4 h-4 text-violet-300" />
              Inventory & Equipment
            </h2>
            <p className="text-[11px] text-slate-400 font-mono-tabular">
              Health {Math.round(playerHealth)}% · Bank ${bankBalance.toLocaleString()} · {Object.values(equipped).filter(Boolean).length}/4 Slots Equipped
            </p>
          </div>
          <button type="button" aria-label="Close Inventory" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Storage Containers */}
        <div className="px-4 py-2 border-b border-white/10 flex flex-wrap items-center gap-2 text-xs shrink-0">
          {(
            [
              { id: 'backpack', label: 'Backpack' },
              { id: 'home_safe', label: 'Home Safe' },
              { id: 'vehicle_trunk', label: 'Vehicle Trunk' },
            ] as const
          ).map((c) => {
            const used = eco.inventory.getContainerCount(c.id);
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`inv-container-${c.id}`}
                onClick={() => setContainer(c.id)}
                className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] cursor-pointer ${
                  container === c.id ? 'bg-violet-500 text-white' : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {c.label} ({used}/{CONTAINER_CAPACITY_120[c.id]})
              </button>
            );
          })}
          <div className="relative flex-1 min-w-[140px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full rounded-lg bg-slate-950 border border-slate-800 pl-7 pr-2 py-1 text-[11px] text-white outline-none focus:border-violet-400"
            />
          </div>
        </div>

        {/* Category Strip */}
        <div className="px-4 py-1.5 border-b border-white/10 flex gap-1.5 overflow-x-auto shrink-0">
          {INV_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 cursor-pointer ${
                category === cat ? 'bg-white text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {feedback && (
          <div className="mx-4 mt-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200 flex justify-between items-center">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer"><X className="w-3 h-3" /></button>
          </div>
        )}

        <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-3 text-xs">
          <div className="grid grid-cols-1 gap-2 content-start">
            {items.length === 0 ? (
              <div className="rounded-lg bg-slate-950 border border-slate-800 p-4 text-center text-slate-400">
                No items in this storage view.
              </div>
            ) : (
              items.map((item) => {
                const isEq = item.equipSlot ? equipped[item.equipSlot] === item.id : false;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`inv-item-${item.id}`}
                    onClick={() => setSelectedId(item.id)}
                    className={`text-left rounded-lg border p-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                      selected?.id === item.id
                        ? 'bg-violet-500/15 border-violet-400'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="font-display font-bold text-white flex items-center gap-1.5">
                        {item.name}
                        {isEq && <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] uppercase">Equipped</span>}
                      </div>
                      <div className="text-[10px] text-slate-400">{item.category} · Cond {item.conditionPct}%</div>
                    </div>
                    <span className="font-mono-tabular font-bold text-slate-200">×{item.quantity}</span>
                  </button>
                );
              })
            )}
          </div>

          {/* Detail & Actions Panel */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-3 h-fit">
            {selected ? (
              <>
                <div>
                  <div className="text-[10px] uppercase text-violet-300 font-bold">{selected.category}</div>
                  <div className="text-sm font-display font-bold text-white">{selected.name}</div>
                  <p className="text-[11px] text-slate-400 mt-1">{selected.description}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono-tabular text-slate-300">
                  <div className="rounded bg-slate-900 px-2 py-1">Qty: <strong className="text-white">{selected.quantity}</strong></div>
                  <div className="rounded bg-slate-900 px-2 py-1">Cond: <strong className="text-emerald-300">{selected.conditionPct}%</strong></div>
                  <div className="rounded bg-slate-900 px-2 py-1">Weight: <strong className="text-white">{selected.weightKg} kg</strong></div>
                  <div className="rounded bg-slate-900 px-2 py-1">In: <strong className="text-sky-300 capitalize">{selected.container.replace('_', ' ')}</strong></div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.consumable && (
                    <button
                      type="button"
                      data-testid="inv-use-btn"
                      onClick={() => {
                        const res = eco.inventory.useConsumable(selected.id);
                        if (res.ok && res.healthRestore > 0) {
                          const s = useGameStore.getState();
                          useGameStore.setState({ playerHealth: Math.min(100, s.playerHealth + res.healthRestore) });
                        }
                        bump(res.message);
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                    >
                      Use (+{selected.healthRestore} HP)
                    </button>
                  )}
                  {selected.equipSlot && (
                    <button
                      type="button"
                      onClick={() => bump(eco.inventory.toggleEquip(selected.id).message)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                    >
                      <Shield className="w-3 h-3" />
                      {equipped[selected.equipSlot] === selected.id ? 'Unequip' : 'Equip'}
                    </button>
                  )}
                  {selected.conditionPct < 100 && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = eco.inventory.repairItem(selected.id);
                        if (res.ok && res.fee > 0) applyBankDelta(-res.fee, 'Fuel & Maintenance', `Repaired ${selected.name}`);
                        bump(res.message);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                    >
                      <Wrench className="w-3 h-3" /> Repair
                    </button>
                  )}
                  {(['backpack', 'home_safe', 'vehicle_trunk'] as const)
                    .filter((c) => c !== selected.container)
                    .map((dest) => (
                      <button
                        key={dest}
                        type="button"
                        onClick={() => bump(eco.inventory.transferItem(selected.id, dest).message)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[10px] cursor-pointer"
                      >
                        → {dest.replace('_', ' ')}
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => bump(eco.inventory.dropItem(selected.id).message)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/20 text-rose-300 font-bold text-[10px] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Drop
                  </button>
                </div>
              </>
            ) : (
              <div className="text-slate-400 text-center py-6">Select an item to inspect or manage.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
