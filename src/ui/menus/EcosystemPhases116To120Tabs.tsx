'use client';

import React from 'react';
import {
  Newspaper,
  Radio,
  Signal,
  Ticket,
  Trophy,
  Wifi,
  Zap,
} from 'lucide-react';
import { TransactionCategory } from '../../game/economy/EconomyManager';
import { WorldEcosystemPhase116To120 } from '../../game/economy/worldEcosystemPhase116To120';

export type DigitalCultureTab = 'telecom' | 'media' | 'sports';

interface EcosystemPhases116To120TabsProps {
  tab: DigitalCultureTab;
  eco120: WorldEcosystemPhase116To120;
  bankBalance: number;
  day: number;
  weather: string;
  applyStoreBalanceChange: (
    deltaCredits: number,
    deltaBank: number,
    category: TransactionCategory,
    description: string
  ) => void;
  onFeedback: (msg: string) => void;
  onMutate: () => void;
}

export const EcosystemPhases116To120Tabs: React.FC<EcosystemPhases116To120TabsProps> = ({
  tab,
  eco120,
  bankBalance,
  day,
  weather,
  applyStoreBalanceChange,
  onFeedback,
  onMutate,
}) => {
  const notifyAndSave = (msg: string) => {
    eco120.saveToLocalStorage();
    onFeedback(msg);
    onMutate();
  };

  if (tab === 'telecom') {
    const facilities = eco120.telecom.getFacilities();
    const plans = eco120.telecom.getPlans();
    const activePlan = eco120.telecom.getActivePlan();
    const outages = eco120.telecom.getOutages();
    const signal = eco120.telecom.computeSignalState('Vice Bay', weather);

    return (
      <div className="space-y-3" data-testid="hub-panel-telecom">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Network Signal</div>
            <div className="text-sky-300 font-display font-bold">{signal.generation} · {signal.signalPct}%</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Telecom Sites</div>
            <div className="text-white font-display font-bold">{facilities.length} Active</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Active Plan</div>
            <div className="text-emerald-300 font-display font-bold truncate">{activePlan.planName}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Outage Tickets</div>
            <div className="text-amber-300 font-display font-bold">{signal.activeOutages}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                const res = eco120.telecom.subscribePlan(p.id, bankBalance);
                if (res.ok) applyStoreBalanceChange(0, -res.fee, 'Civic Service', `${p.providerName} ${p.planName}`);
                notifyAndSave(res.message);
              }}
              className={`px-3 py-1.5 rounded font-bold cursor-pointer ${
                p.id === activePlan.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Wifi className="w-3 h-3 inline mr-1" />
              {p.planName} (${p.pricePerTerm})
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const o = eco120.telecom.reportOutage('Harbor Fibre Node', 'fibre_cut', day);
              notifyAndSave(`Logged simulated telecom outage ${o.outageId}.`);
            }}
            className="px-3 py-1.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold cursor-pointer"
          >
            <Zap className="w-3 h-3 inline mr-1" />
            Outage Drill
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {facilities.map((f) => (
            <div key={f.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 flex justify-between items-center gap-2">
              <div>
                <div className="font-display font-bold text-white flex items-center gap-1.5">
                  <Signal className="w-3.5 h-3.5 text-sky-400" />
                  {f.name}
                </div>
                <div className="text-[11px] text-slate-400 capitalize">
                  {f.type.replace(/_/g, ' ')} · {f.band} · {f.capacityGbps} Gbps · {f.conditionPct}% cond
                </div>
              </div>
              <span className="text-[10px] font-mono-tabular text-emerald-300">{f.utilizationPct}% load</span>
            </div>
          ))}
        </div>

        {outages.length > 0 && (
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-xs">
            <div className="font-display font-bold text-white">Telecom Outage Restoration</div>
            {outages.slice(0, 4).map((o) => (
              <div key={o.outageId} className="flex justify-between items-center bg-slate-900/70 rounded px-2 py-1 text-[11px]">
                <span className="text-slate-200">{o.outageId} · {o.zoneLabel} — <strong className="capitalize text-amber-300">{o.stage.replace('_', ' ')}</strong></span>
                {o.stage !== 'restored' && (
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco120.telecom.advanceOutage(o.outageId).message)}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] cursor-pointer"
                  >
                    Advance →
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === 'media') {
    const facilities = eco120.media.getFacilities();
    const stations = eco120.media.getRadioStations();
    const activeRadio = eco120.media.getActiveRadio();
    const articles = eco120.media.getArticles();
    const audit = eco120.media.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-media">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Media Studios</div>
            <div className="text-white font-display font-bold">{audit.facilityCount} Active</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Radio Stations</div>
            <div className="text-amber-300 font-display font-bold">{audit.radioCount} On Air</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Published Stories</div>
            <div className="text-sky-300 font-display font-bold">{audit.articleCount}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Ad Revenue</div>
            <div className="text-emerald-300 font-display font-bold">${audit.totalRevenue.toLocaleString()}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {stations.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                eco120.media.setActiveRadio(st.id);
                notifyAndSave(`Tuned radio to ${st.name} (${st.frequency}).`);
              }}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer flex items-center gap-1 ${
                activeRadio.id === st.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-200'
              }`}
            >
              <Radio className="w-3 h-3" /> {st.name} ({st.frequency})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2">
            <div className="font-display font-bold text-white flex items-center gap-1.5">
              <Newspaper className="w-3.5 h-3.5 text-sky-400" />
              Newsroom Headlines (World-Event Driven)
            </div>
            {articles.slice(0, 6).map((a) => (
              <div key={a.articleId} className="bg-slate-900/70 rounded px-2.5 py-1.5">
                <div className="text-[10px] text-sky-300 uppercase">{a.source} · {a.category} · Day {a.day}</div>
                <div className="text-white font-semibold">{a.headline}</div>
                <div className="text-[11px] text-slate-400">{a.summary}</div>
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5">
            <div className="font-display font-bold text-white">Broadcasting & Press Offices</div>
            {facilities.map((f) => (
              <div key={f.id} className="bg-slate-900/70 rounded px-2.5 py-1.5 flex justify-between gap-2 text-[11px]">
                <div>
                  <div className="text-white font-semibold">{f.name}</div>
                  <div className="text-slate-400 capitalize">{f.type.replace(/_/g, ' ')} · {f.staffCount} staff</div>
                </div>
                <span className="text-emerald-300 font-mono-tabular">${f.revenueTotal.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Sports & Entertainment (Phase 118)
  const venues = eco120.sports.getVenues();
  const standings = eco120.sports.getStandings();
  const matches = eco120.sports.getMatches();
  const tickets = eco120.sports.getTickets();
  const audit = eco120.sports.getAuditSummary();

  return (
    <div className="space-y-3" data-testid="hub-panel-sports">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Venues & Arenas</div>
          <div className="text-white font-display font-bold">{audit.venueCount} Open</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Matches Played</div>
          <div className="text-sky-300 font-display font-bold">{audit.matchCount}</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">My Tickets</div>
          <div className="text-amber-300 font-display font-bold">{audit.ticketCount}</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Venue Revenue</div>
          <div className="text-emerald-300 font-display font-bold">${audit.totalRevenue.toLocaleString()}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          data-testid="sports-sim-cricket"
          onClick={() => {
            const m = eco120.sports.simulateMatch('cricket', day);
            eco120.media.publishArticle('sports', 'Stadium Talk AM', `${m.homeTeam} vs ${m.awayTeam}: ${m.scoreLabel}`, `${m.attendance.toLocaleString()} fans attended the cricket clash.`, day);
            notifyAndSave(`Cricket result published: ${m.homeTeam} vs ${m.awayTeam} (${m.scoreLabel}).`);
          }}
          className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
        >
          <Trophy className="w-3 h-3 inline mr-1" /> Play Cricket Match
        </button>
        <button
          type="button"
          onClick={() => {
            const m = eco120.sports.simulateMatch('football', day);
            eco120.media.publishArticle('sports', 'Stadium Talk AM', `${m.homeTeam} vs ${m.awayTeam}: ${m.scoreLabel}`, `${m.attendance.toLocaleString()} fans attended the football fixture.`, day);
            notifyAndSave(`Football result published: ${m.homeTeam} vs ${m.awayTeam} (${m.scoreLabel}).`);
          }}
          className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
        >
          <Trophy className="w-3 h-3 inline mr-1" /> Play Football Match
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
        {venues.map((v) => (
          <div key={v.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-display font-bold text-white">{v.name}</div>
              <div className="text-[11px] text-slate-400 capitalize">{v.type.replace(/_/g, ' ')} · Cap {v.capacity.toLocaleString()}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                const res = eco120.sports.purchaseTicket(v.id, `${v.name} Pass`, bankBalance, day);
                if (res.ok) applyStoreBalanceChange(0, -res.fee, 'Civic Service', `Event ticket: ${v.name}`);
                notifyAndSave(res.message);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[10px] cursor-pointer shrink-0"
            >
              <Ticket className="w-3 h-3" /> ${v.ticketPrice}
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1">
          <div className="font-display font-bold text-white">League Standings</div>
          {standings.map((t) => (
            <div key={t.id} className="flex justify-between text-[11px] text-slate-300">
              <span><strong className="text-white">{t.name}</strong> ({t.sport})</span>
              <span className="font-mono-tabular">P{t.played} · W{t.won} · <strong className="text-emerald-300">{t.points} pts</strong></span>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1">
          <div className="font-display font-bold text-white">Recent Results & Tickets ({tickets.length})</div>
          {matches.slice(0, 4).map((m) => (
            <div key={m.matchId} className="text-[11px] text-sky-300">
              {m.homeTeam} vs {m.awayTeam}: <strong className="text-white">{m.scoreLabel}</strong>
            </div>
          ))}
          {matches.length === 0 && <div className="text-[11px] text-slate-400">Run a match above to generate live scores and news headlines.</div>}
        </div>
      </div>
    </div>
  );
};
