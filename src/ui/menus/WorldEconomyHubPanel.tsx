'use client';

import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Building2,
  Bus,
  CreditCard,
  Droplets,
  Factory,
  GraduationCap,
  HardHat,
  HeartPulse,
  Home,
  Hotel,
  Landmark,
  Plane,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Signal,
  Sprout,
  TrafficCone,
  TrendingDown,
  TrendingUp,
  Trophy,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { createLedgerEntry } from '../../game/economy/EconomyManager';
import { getWorldEconomyEcosystem } from '../../game/economy/worldEconomyEcosystemPhase105';
import { getWorldEcosystemPhase106To110 } from '../../game/economy/worldEcosystemPhase106To110';
import { getWorldEcosystemPhase111To115 } from '../../game/economy/worldEcosystemPhase111To115';
import { getWorldEcosystemPhase116To120 } from '../../game/economy/worldEcosystemPhase116To120';
import { getWorldExpansionPhase121To130 } from '../../game/systems121_130/worldExpansionPhase121To130';
import { LoanType102 } from '../../game/economy/bankingCreditPhase102';
import { RenovationTier103 } from '../../game/economy/realEstateMarketPhase103';
import { EcosystemPhases106To110Tabs, ExtendedHubTab } from './EcosystemPhases106To110Tabs';
import { CivicInfraTab, EcosystemPhases111To115Tabs } from './EcosystemPhases111To115Tabs';
import { DigitalCultureTab, EcosystemPhases116To120Tabs } from './EcosystemPhases116To120Tabs';
import { EcosystemPhases121To130Tabs, ExpansionHubTab } from './EcosystemPhases121To130Tabs';

type HubSubTab = 'markets' | 'banking' | 'property' | 'construction' | 'industry' | ExtendedHubTab | CivicInfraTab | DigitalCultureTab | ExpansionHubTab;

export const WorldEconomyHubPanel: React.FC<{ onFeedback: (msg: string) => void }> = ({
  onFeedback,
}) => {
  const credits = useGameStore((s) => s.credits);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const season = useGameStore((s) => s.season);
  const ownedBusinessIds = useGameStore((s) => s.ownedBusinessIds);
  const ownedPropertyIds = useGameStore((s) => s.ownedPropertyIds);
  const financialLedger = useGameStore((s) => s.financialLedger);

  const [tab, setTab] = useState<HubSubTab>('markets');
  const [tick, setTick] = useState(0);
  const [loanType, setLoanType] = useState<LoanType102>('personal');
  const [loanAmount, setLoanAmount] = useState(5000);
  const [pinOld, setPinOld] = useState('1234');
  const [pinNew, setPinNew] = useState('');
  const [selectedAtmId, setSelectedAtmId] = useState('atm_vb_ocean');

  const eco = useMemo(() => {
    const inst = getWorldEconomyEcosystem();
    inst.loadFromLocalStorageOnce();
    inst.syncOwnershipFromStore(ownedBusinessIds, ownedPropertyIds);
    return inst;
  }, [ownedBusinessIds, ownedPropertyIds]);

  const eco110 = useMemo(() => {
    const inst = getWorldEcosystemPhase106To110();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  const eco115 = useMemo(() => {
    const inst = getWorldEcosystemPhase111To115();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  const eco120 = useMemo(() => {
    const inst = getWorldEcosystemPhase116To120();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  const exp = useMemo(() => {
    const inst = getWorldExpansionPhase121To130();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  const bump = () => {
    eco.saveToLocalStorage();
    eco110.saveToLocalStorage();
    eco115.saveToLocalStorage();
    eco120.saveToLocalStorage();
    exp.saveToLocalStorage();
    setTick((t) => t + 1);
  };

  const applyStoreBalanceChange = (
    deltaCredits: number,
    deltaBank: number,
    category: Parameters<typeof createLedgerEntry>[0],
    description: string
  ) => {
    const s = useGameStore.getState();
    const nextCredits = Math.max(0, Math.round(s.credits + deltaCredits));
    const nextBank = Math.max(0, Math.round(s.bankBalance + deltaBank));
    const entry = createLedgerEntry(
      category,
      description,
      Math.round(deltaCredits + deltaBank),
      nextCredits + nextBank,
      s.timeOfDay
    );
    useGameStore.setState({
      credits: nextCredits,
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
    });
  };

  const handleAdvanceDay = () => {
    const nextDay = eco.getCurrentDay() + 1;
    const res = eco.stepEconomicDay(nextDay, {
      season,
      weather,
      primaryBankBalance: bankBalance,
    });
    if (!res.settled) return;

    const res110 = eco110.stepEcosystemDay(res.day, {
      season,
      weather,
    });

    const res115 = eco115.stepCivicDay(res.day, {
      season,
      weather,
    });

    const res120 = eco120.stepCultureDay(res.day, {
      weather,
    });

    exp.stepExpansionDay(res.day, {
      weather,
      gameHour: timeOfDay,
      matchHeadline: res120.matchHeadline,
    });

    const netBankDelta = Math.round(res.rentCollected - res.autoLoanDue);
    if (netBankDelta !== 0) {
      applyStoreBalanceChange(
        0,
        netBankDelta,
        netBankDelta >= 0 ? 'Real Estate' : 'Bank Transfer',
        `Day ${res.day} settlement: Rent +$${res.rentCollected}, Auto Loan -$${Math.round(res.autoLoanDue)}`
      );
    }
    onFeedback(
      `Day ${res.day}: ${res.producedUnits} factory u, retail $${Math.round(res110.retailNpcRevenue)}, edu $${res115.educationRevenue}, recycled ${res115.recycledTons}t${res120.matchHeadline ? `, ${res120.matchHeadline}` : ''}.`
    );
    bump();
  };

  const handleBuyStock = (ticker: string) => {
    const res = eco.globalEconomy.buyShares(ticker, 10, bankBalance, eco.getCurrentDay());
    if (res.ok) {
      applyStoreBalanceChange(0, -res.cost, 'Bank Transfer', `Bought 10 ${ticker} shares (in-game market)`);
    }
    onFeedback(res.message);
    bump();
  };

  const handleSellStock = (ticker: string) => {
    const res = eco.globalEconomy.sellShares(ticker, 10, eco.getCurrentDay());
    if (res.ok) {
      applyStoreBalanceChange(0, res.proceeds, 'Business Dividend', `Sold 10 ${ticker} shares (in-game market)`);
    }
    onFeedback(res.message);
    bump();
  };

  const handleTakeLoan = () => {
    const res = eco.banking.applyForLoan(
      loanType,
      loanAmount,
      'bank_uvnb',
      eco.getCurrentDay(),
      eco.globalEconomy.getMacroSummary().centralPolicyRate
    );
    if (res.ok && res.loan) {
      applyStoreBalanceChange(0, res.loan.principalOriginal, 'Bank Transfer', `${loanType.toUpperCase()} loan disbursed`);
    }
    onFeedback(res.message);
    bump();
  };

  const handlePayLoan = (loanId: string, amount: number) => {
    const res = eco.banking.makeLoanPayment(loanId, amount, bankBalance, eco.getCurrentDay());
    if (res.ok) {
      applyStoreBalanceChange(0, -res.paidAmount, 'Bank Transfer', `Loan payment (${loanId})`);
    }
    onFeedback(res.message);
    bump();
  };

  const handleAccountTransfer = (
    dir: 'primary_to_savings' | 'savings_to_primary'
  ) => {
    const res = eco.banking.transferBetweenPlayerAccounts(dir, 1000, bankBalance, eco.getCurrentDay());
    if (res.ok) {
      applyStoreBalanceChange(
        0,
        res.primaryDelta,
        'Bank Transfer',
        dir === 'primary_to_savings' ? 'Checking → Savings ($1,000)' : 'Savings → Checking ($1,000)'
      );
    }
    onFeedback(res.message);
    bump();
  };

  const handleAtmQuick = (kind: 'withdraw' | 'deposit') => {
    if (kind === 'withdraw' && bankBalance < 500) {
      onFeedback('Insufficient checking balance for $500 ATM withdrawal.');
      return;
    }
    if (kind === 'deposit' && credits < 500) {
      onFeedback('Insufficient wallet cash for $500 ATM deposit.');
      return;
    }
    const res = eco.banking.recordAtmAction(selectedAtmId, kind, 500, eco.getCurrentDay());
    if (res.ok) {
      applyStoreBalanceChange(
        kind === 'withdraw' ? 500 : -500,
        kind === 'withdraw' ? -500 : 500,
        'Bank Transfer',
        `ATM ${kind} ($500)`
      );
    }
    onFeedback(res.message);
    bump();
  };

  const handlePinChange = () => {
    const res = eco.banking.changeSimulatedPin(pinOld, pinNew, eco.getCurrentDay());
    if (res.ok) {
      setPinOld(pinNew);
      setPinNew('');
    }
    onFeedback(res.message);
    bump();
  };

  const handleRenovate = (propertyId: string, tier: RenovationTier103) => {
    const res = eco.realEstate.applyRenovation(propertyId, tier, bankBalance);
    if (res.ok) {
      applyStoreBalanceChange(0, -res.cost, 'Real Estate', `Renovation (${tier}) on ${propertyId}`);
    }
    onFeedback(res.message);
    bump();
  };

  const handleFundProject = (projectId: string) => {
    const res = eco.construction.fundAndAdvanceProject(projectId, 5000, bankBalance, weather);
    if (res.ok) {
      applyStoreBalanceChange(0, -res.spent, 'Real Estate', `Construction funding (${projectId})`);
      if (res.completedNow) {
        const proj = eco.construction.getProjects().find((p) => p.id === projectId);
        if (proj?.linkedPropertyId) {
          eco.realEstate.boostPropertyConditionFromConstruction(proj.linkedPropertyId, 0.25, 0.14);
        }
      }
    }
    onFeedback(res.message);
    bump();
  };

  const handleFactoryMaint = (facilityId: string) => {
    const res = eco.industry.performMaintenance(facilityId);
    onFeedback(res.message);
    bump();
  };

  // Re-read snapshots when tick updates
  void tick;
  const macro = eco.globalEconomy.getMacroSummary();
  const indices = eco.globalEconomy.getMarketIndices();
  const stocks = eco.globalEconomy.getStocks();
  const portfolio = eco.globalEconomy.getPortfolio();
  const news = eco.globalEconomy.getNews().slice(0, 4);
  const settlements = eco.globalEconomy.getSettlements();
  const audit101 = eco.globalEconomy.verifyAccountingIntegrity();

  const accounts = eco.banking.getAccounts(bankBalance);
  const atms = eco.banking.getAtms();
  const loans = eco.banking.getLoans();
  const creditScore = eco.banking.getCreditScore();
  const creditLabel = eco.banking.getCreditRatingLabel();
  const bankNotes = eco.banking.getNotifications().slice(0, 3);

  const listings = eco.realEstate.getListings();
  const projects = eco.construction.getProjects();
  const matStock = eco.construction.getSiteMaterialStock();
  const facilities = eco.industry.getFacilities();
  const routes = eco.industry.getRoutes();
  const envSummary = eco.industry.getEnvironmentalSummary();

  return (
    <div className="mt-4 space-y-4" data-testid="world-economy-hub-panel">
      {/* Compact Header Summary & Day Step */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-950 border border-slate-800 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular">
          <span className="text-slate-300">
            Day <strong className="text-white">{eco.getCurrentDay()}</strong>
          </span>
          <span className="text-slate-300">
            Inflation <strong className="text-amber-300">{(macro.globalInflationAnnual * 100).toFixed(2)}%</strong>
          </span>
          <span className="text-slate-300">
            Growth <strong className="text-emerald-300">{(macro.globalGrowthAnnual * 100).toFixed(2)}%</strong>
          </span>
          <span className="text-slate-300">
            Credit <strong className="text-sky-300">{creditScore} ({creditLabel})</strong>
          </span>
          <span className="text-[11px] text-slate-400">
            In-Game Fictional Economy · {financialLedger.length} Ledger Entries
          </span>
        </div>
        <button
          type="button"
          data-testid="ecosystem-advance-day-btn"
          onClick={handleAdvanceDay}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Simulate Next Day
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'markets', label: 'Markets & Regions', icon: TrendingUp },
            { id: 'banking', label: 'Banks, ATMs & Loans', icon: Landmark },
            { id: 'property', label: `Property (${listings.length})`, icon: Home },
            { id: 'construction', label: `Construction (${projects.length})`, icon: HardHat },
            { id: 'industry', label: `Industry (${facilities.length})`, icon: Factory },
            { id: 'retail', label: 'Retail & Malls', icon: ShoppingBag },
            { id: 'logistics', label: 'Wholesale & Freight', icon: Truck },
            { id: 'farms', label: 'Farms & Crops', icon: Sprout },
            { id: 'hospitality', label: 'Dining & Hotels', icon: Hotel },
            { id: 'health', label: 'Health & EMS', icon: HeartPulse },
            { id: 'education', label: 'Education', icon: GraduationCap },
            { id: 'government', label: 'Civic & Gov', icon: Building2 },
            { id: 'emergency', label: 'Police & Fire', icon: ShieldAlert },
            { id: 'energy', label: 'Power Grid', icon: Zap },
            { id: 'water', label: 'Water & Waste', icon: Droplets },
            { id: 'telecom', label: 'Telecoms', icon: Signal },
            { id: 'media', label: 'Media & News', icon: Radio },
            { id: 'sports', label: 'Sports & Venues', icon: Trophy },
            { id: 'clothing_store', label: 'Clothing Stores', icon: Shirt },
            { id: 'transit', label: 'Public Transit', icon: Bus },
            { id: 'aviation', label: 'Aviation', icon: Plane },
            { id: 'marine', label: 'Marine', icon: Anchor },
            { id: 'traffic', label: 'Traffic TMC', icon: TrafficCone },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`hub-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PHASE 101 MARKETS & REGIONAL ECONOMY */}
      {tab === 'markets' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {indices.map((idx) => (
              <div key={idx.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3">
                <div className="text-[11px] font-mono-tabular text-slate-400">{idx.name}</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-lg font-display font-bold text-white">{idx.value.toLocaleString()}</span>
                  <span className={`text-xs font-mono-tabular font-bold ${idx.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {idx.changePct >= 0 ? '+' : ''}{idx.changePct}%
                  </span>
                </div>
              </div>
            ))}
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
              <div className="text-[11px] font-mono-tabular text-slate-400">Tracked Ecosystem Integrity</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-display font-bold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                {audit101.isValid ? 'Balanced' : 'Check Needed'} · {audit101.totalBusinesses} Biz / {audit101.settlementCoverageCount} Towns
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Portfolio Value: ${macro.portfolioMarketValue.toLocaleString()} · Duplicate TX Blocked: {audit101.duplicateTxCount}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono-tabular">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-3 py-2">Ticker</th>
                  <th className="px-3 py-2">Company (Simulated)</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Held</th>
                  <th className="px-3 py-2 text-right">Trade (10 Shares)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {stocks.map((st) => {
                  const held = portfolio.find((p) => p.ticker === st.ticker);
                  return (
                    <tr key={st.ticker} className="hover:bg-slate-900/60">
                      <td className="px-3 py-2 font-bold text-amber-300">{st.ticker}</td>
                      <td className="px-3 py-2 text-slate-200">{st.companyName}</td>
                      <td className="px-3 py-2 text-white">
                        ${st.price.toFixed(2)}{' '}
                        <span className={st.dayChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {st.dayChangePct >= 0 ? <TrendingUp className="inline w-3 h-3" /> : <TrendingDown className="inline w-3 h-3" />}{' '}
                          {st.dayChangePct >= 0 ? '+' : ''}{st.dayChangePct}%
                        </span>
                      </td>
                      <td className="px-3 py-2 text-sky-300">{held ? held.shares : 0}</td>
                      <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleBuyStock(st.ticker)}
                          className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                        >
                          Buy
                        </button>
                        <button
                          type="button"
                          disabled={!held || held.shares < 10}
                          onClick={() => handleSellStock(st.ticker)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-bold cursor-pointer"
                        >
                          Sell
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
              <div className="text-xs font-display font-bold text-white mb-2">Economic News & Events (Simulated)</div>
              <div className="space-y-1.5 text-xs text-slate-300">
                {news.map((n) => (
                  <div key={n.id} className="border-l-2 border-amber-500/70 pl-2">
                    <div className="font-semibold text-slate-100">{n.headline}</div>
                    <div className="text-[11px] text-slate-400">{n.impactSummary}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
              <div className="text-xs font-display font-bold text-white mb-2">Regional Snapshot ({settlements.length} Settlements)</div>
              <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono-tabular">
                {settlements.slice(0, 8).map((s) => (
                  <div key={s.settlementId} className="flex justify-between text-slate-300">
                    <span className="truncate pr-2">{s.name}</span>
                    <span className="text-slate-400">
                      ${s.avgHouseholdIncomeDaily}/d · Infl {(s.inflationRateAnnual * 100).toFixed(1)}% · {s.businessCount} biz
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PHASE 102 BANKING, ATMs, LOANS & CREDIT */}
      {tab === 'banking' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {accounts.map((acc) => (
              <div key={acc.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400 font-mono-tabular uppercase">{acc.type} Account</div>
                <div className="text-xs font-semibold text-slate-200">{acc.label}</div>
                <div className="mt-1 text-lg font-display font-bold text-emerald-300">
                  ${acc.balance.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">Simulated APY: {(acc.apy * 100).toFixed(1)}%</div>
                {acc.type === 'savings' && (
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAccountTransfer('primary_to_savings')}
                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white cursor-pointer"
                    >
                      +$1k Save
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAccountTransfer('savings_to_primary')}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                    >
                      -$1k Pull
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* ATM & Simulated PIN */}
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
                <CreditCard className="w-4 h-4 text-sky-400" />
                ATM Terminal & Simulated PIN
              </div>
              <select
                value={selectedAtmId}
                onChange={(e) => setSelectedAtmId(e.target.value)}
                className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-100"
              >
                {atms.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} (Limit ${a.dailyWithdrawLimit})
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAtmQuick('withdraw')}
                  className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Withdraw $500
                </button>
                <button
                  type="button"
                  onClick={() => handleAtmQuick('deposit')}
                  className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Deposit $500
                </button>
              </div>
              <div className="flex gap-1.5 pt-1 border-t border-slate-800">
                <input
                  type="text"
                  maxLength={4}
                  value={pinOld}
                  onChange={(e) => setPinOld(e.target.value)}
                  placeholder="Current PIN"
                  className="w-24 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white font-mono-tabular"
                />
                <input
                  type="text"
                  maxLength={4}
                  value={pinNew}
                  onChange={(e) => setPinNew(e.target.value)}
                  placeholder="New 4-digit"
                  className="w-28 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white font-mono-tabular"
                />
                <button
                  type="button"
                  onClick={handlePinChange}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 cursor-pointer"
                >
                  Set PIN
                </button>
              </div>
            </div>

            {/* Loans & Amortization */}
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2.5">
              <div className="text-xs font-display font-bold text-white">
                In-Game Loans · Credit Score {creditScore} ({creditLabel})
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value as LoanType102)}
                  className="rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-slate-100"
                >
                  <option value="personal">Personal</option>
                  <option value="vehicle">Vehicle</option>
                  <option value="property">Property</option>
                  <option value="business">Business</option>
                  <option value="education">Education</option>
                </select>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-28 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white font-mono-tabular"
                />
                <button
                  type="button"
                  onClick={handleTakeLoan}
                  className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Apply Loan
                </button>
              </div>
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {loans.length === 0 ? (
                  <div className="text-[11px] text-slate-400">No active loans. Default ATM PIN is 1234.</div>
                ) : (
                  loans.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular bg-slate-900 rounded px-2 py-1">
                      <span className="text-slate-200">
                        {l.type} · ${l.remainingPrincipal.toLocaleString()} left ({l.status})
                      </span>
                      {l.status !== 'paid_off' && (
                        <button
                          type="button"
                          onClick={() => handlePayLoan(l.id, l.remainingPrincipal)}
                          className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          Pay Off
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {bankNotes.length > 0 && (
            <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-[11px] text-slate-300 space-y-0.5">
              {bankNotes.map((n) => (
                <div key={n.id}>• {n.message}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PHASE 103 REAL ESTATE & HOUSING MARKET */}
      {tab === 'property' && (
        <div className="rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-xs font-mono-tabular">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-3 py-2">Property</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Owner</th>
                <th className="px-3 py-2">Market Value</th>
                <th className="px-3 py-2">Interior</th>
                <th className="px-3 py-2 text-right">Upgrade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {listings.map((p) => (
                <tr key={p.id} className="hover:bg-slate-900/60">
                  <td className="px-3 py-2 text-slate-100 font-semibold">{p.name}</td>
                  <td className="px-3 py-2 text-slate-300">{p.category}</td>
                  <td className="px-3 py-2 text-amber-300">{p.ownerKind}</td>
                  <td className="px-3 py-2 text-emerald-300">
                    ${p.currentMarketValue.toLocaleString()} ({Math.round(p.condition01 * 100)}%)
                  </td>
                  <td className="px-3 py-2 text-slate-400">
                    {p.enterableInterior ? 'Enterable' : 'Exterior Only'}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleRenovate(p.id, 'basic')}
                      className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                    >
                      Renovate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: PHASE 104 CONSTRUCTION & CITY DEVELOPMENT */}
      {tab === 'construction' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {projects.map((p) => (
              <div key={p.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-400" />
                      {p.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Stage {p.stageIndex + 1}/10: <strong className="text-sky-300">{p.stage.replace(/_/g, ' ')}</strong> · {p.architecturalStyle.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFundProject(p.id)}
                    className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Fund $5k
                  </button>
                </div>
                <div className="w-full h-1.5 rounded bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${Math.round(((p.stageIndex + p.stageProgress01) / 10) * 100)}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between text-[11px] font-mono-tabular text-slate-400">
                  <span>Budget: ${p.spentBudget.toLocaleString()} / ${p.totalBudget.toLocaleString()}</span>
                  <span>Crew: {p.assignedWorkers} · Weather: {Math.round(p.lastWeatherFactor * 100)}%</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Vehicles: {p.equipmentVehicles.join(', ')}
                  {p.blockedReason ? ` · Blocked: ${p.blockedReason}` : ''}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 text-[11px] font-mono-tabular text-slate-300 flex flex-wrap gap-3">
            {Object.entries(matStock).map(([mat, qty]) => (
              <span key={mat}>
                {mat.replace(/_/g, ' ')}: <strong className="text-white">{qty}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PHASE 105 INDUSTRIAL MANUFACTURING & SUPPLY CHAINS */}
      {tab === 'industry' && (
        <div className="space-y-3">
          <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 flex flex-wrap gap-4 text-[11px] font-mono-tabular text-slate-300">
            <span>Facilities: <strong className="text-white">{envSummary.facilityCount} (11 Types)</strong></span>
            <span>Net Energy: <strong className="text-amber-300">{envSummary.netEnergyMwh} MWh/d</strong></span>
            <span>Water: <strong className="text-sky-300">{envSummary.totalWaterL.toLocaleString()} L/d</strong></span>
            <span>Recycled: <strong className="text-emerald-300">{envSummary.avgRecycledPct}%</strong></span>
            <span>CO₂: <strong className="text-slate-200">{envSummary.totalCo2Tons} t/d</strong></span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {facilities.map((f) => (
              <div key={f.id} className="rounded-lg bg-slate-950 border border-slate-800 p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">{f.name}</div>
                  <div className="text-[11px] font-mono-tabular text-slate-400">
                    {f.type.replace(/_/g, ' ')} · {f.activeStage.replace(/_/g, ' ')} · Out {f.dailyOutputUnits}/d · Health {Math.round(f.equipmentHealth01 * 100)}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleFactoryMaint(f.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 shrink-0 cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  Service
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
            <div className="text-xs font-display font-bold text-white mb-1.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-emerald-400" />
              Active Supply Chain Routes (Simulated)
            </div>
            <div className="space-y-1 text-[11px] font-mono-tabular text-slate-300">
              {routes.map((r) => (
                <div key={r.id} className="flex flex-wrap justify-between gap-2">
                  <span>{r.fromLabel} → {r.toLabel} ({r.cargoMaterial.replace(/_/g, ' ')})</span>
                  <span className={r.status === 'active' ? 'text-emerald-400' : 'text-amber-300'}>
                    {r.transportMode} · {r.dailyVolumeUnits} u/d · {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="text-[11px] text-slate-500">
            Last simulated time: {Math.floor(timeOfDay).toString().padStart(2, '0')}:00 · Background industrial/NPC statistics are simulated locally; checking & wallet balances sync with the main game store.
          </div>
        </div>
      )}

      {(tab === 'retail' || tab === 'logistics' || tab === 'farms' || tab === 'hospitality' || tab === 'health') && (
        <EcosystemPhases106To110Tabs
          tab={tab}
          eco110={eco110}
          credits={credits}
          bankBalance={bankBalance}
          day={eco.getCurrentDay()}
          applyStoreBalanceChange={applyStoreBalanceChange}
          onFeedback={onFeedback}
          onMutate={bump}
        />
      )}

      {(tab === 'education' || tab === 'government' || tab === 'emergency' || tab === 'energy' || tab === 'water') && (
        <EcosystemPhases111To115Tabs
          tab={tab}
          eco115={eco115}
          bankBalance={bankBalance}
          day={eco.getCurrentDay()}
          hour={timeOfDay}
          weather={weather}
          season={season}
          applyStoreBalanceChange={applyStoreBalanceChange}
          onFeedback={onFeedback}
          onMutate={bump}
        />
      )}

      {(tab === 'telecom' || tab === 'media' || tab === 'sports') && (
        <EcosystemPhases116To120Tabs
          tab={tab}
          eco120={eco120}
          bankBalance={bankBalance}
          day={eco.getCurrentDay()}
          weather={weather}
          applyStoreBalanceChange={applyStoreBalanceChange}
          onFeedback={onFeedback}
          onMutate={bump}
        />
      )}

      {(tab === 'clothing_store' || tab === 'transit' || tab === 'aviation' || tab === 'marine' || tab === 'traffic') && (
        <EcosystemPhases121To130Tabs
          tab={tab}
          exp={exp}
          bump={bump}
          onFeedback={onFeedback}
        />
      )}
    </div>
  );
};
