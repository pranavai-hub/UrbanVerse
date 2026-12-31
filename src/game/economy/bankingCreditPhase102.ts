import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 102 — BANKING, LOANS, CREDIT & PERSONAL FINANCE SIMULATION
// Fictional in-game banking network: multiple banks, branches, interactive
// ATMs, savings/current accounts, 5 loan types with exact amortization,
// gradual credit score simulation, NPC/business banking aggregates, and
// strict duplicate-tx / negative-balance guards.
// ============================================================================

export type LoanType102 = 'personal' | 'vehicle' | 'property' | 'business' | 'education';

export const ALL_5_LOAN_TYPES: LoanType102[] = [
  'personal',
  'vehicle',
  'property',
  'business',
  'education',
];

export interface FictionalBank {
  id: string;
  name: string;
  shortCode: string;
  hqSettlementId: PopulationSettlementId;
  savingsApy: number; // annual simulated interest rate
  baseLoanApr: number;
  branchCount: number;
  atmCount: number;
  simulatedCustomerCount: number;
  simulatedDepositsM: number;
}

export interface AtmTerminal {
  id: string;
  bankId: string;
  settlementId: PopulationSettlementId;
  label: string;
  dailyWithdrawLimit: number;
  cashAvailable: number;
  isOnline: boolean;
}

export interface BankAccount102 {
  id: string;
  bankId: string;
  type: 'current' | 'savings' | 'business';
  label: string;
  balance: number; // for primary current account, synced with store.bankBalance
  apy: number;
  isPrimaryStoreSynced: boolean;
}

export interface LoanRecord102 {
  id: string;
  bankId: string;
  type: LoanType102;
  principalOriginal: number;
  remainingPrincipal: number;
  annualInterestRate: number;
  termDays: number;
  dailyPayment: number;
  daysElapsed: number;
  missedPayments: number;
  nextDueDay: number;
  status: 'active' | 'paid_off' | 'delinquent';
}

export interface BankNotification {
  id: string;
  day: number;
  kind: 'info' | 'warning' | 'payment' | 'credit';
  message: string;
}

export interface BankActivityEntry {
  txId: string;
  day: number;
  channel: 'atm' | 'digital' | 'loan' | 'interest';
  bankId: string;
  amount: number;
  description: string;
}

export interface BankingSnapshotP102 {
  version: 1;
  savingsBalance: number;
  businessAccountBalance: number;
  creditScore: number;
  pinCheckHash: string;
  pinLockedAttempts: number;
  loans: LoanRecord102[];
  recentActivity: BankActivityEntry[];
  notifications: BankNotification[];
  processedTxIds: string[];
  lastSettledDay: number;
  totalOnTimePayments: number;
}

const LOAN_PRESETS: Record<
  LoanType102,
  { minAmount: number; maxAmount: number; baseAprSpread: number; defaultTermDays: number; minCredit: number }
> = {
  personal: { minAmount: 1000, maxAmount: 25000, baseAprSpread: 0.035, defaultTermDays: 20, minCredit: 520 },
  vehicle: { minAmount: 5000, maxAmount: 120000, baseAprSpread: 0.015, defaultTermDays: 30, minCredit: 580 },
  property: { minAmount: 15000, maxAmount: 350000, baseAprSpread: 0.004, defaultTermDays: 60, minCredit: 630 },
  business: { minAmount: 10000, maxAmount: 250000, baseAprSpread: 0.022, defaultTermDays: 45, minCredit: 610 },
  education: { minAmount: 1500, maxAmount: 40000, baseAprSpread: 0.008, defaultTermDays: 40, minCredit: 480 },
};

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// Purely simulated in-game PIN digest (no real banking or crypto claim)
function simPinDigest(pin: string): string {
  let h = 5381;
  const s = `uv_sim_pin_${pin}`;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33) ^ s.charCodeAt(i);
  }
  return `pin_${(h >>> 0).toString(16)}`;
}

export function computeDailyAmortizedPayment(
  principal: number,
  annualRate: number,
  termDays: number
): number {
  if (principal <= 0 || termDays <= 0) return 0;
  const dailyRate = annualRate / 365;
  if (dailyRate <= 0.000001) return round2(principal / termDays);
  const factor = Math.pow(1 + dailyRate, termDays);
  return round2((principal * dailyRate * factor) / (factor - 1));
}

const MAX_TX_IDS = 800;
const MAX_ACTIVITY = 60;
const MAX_NOTIFICATIONS = 12;

export class BankingCreditPhase102 {
  private banks: FictionalBank[] = [];
  private atms: AtmTerminal[] = [];
  private savingsBalance = 0;
  private businessAccountBalance = 0;
  private creditScore = 695;
  private pinCheckHash = simPinDigest('1234'); // simulated default ATM PIN
  private pinLockedAttempts = 0;
  private loans: LoanRecord102[] = [];
  private recentActivity: BankActivityEntry[] = [];
  private notifications: BankNotification[] = [];
  private processedTxIds: Set<string> = new Set();
  private processedTxOrder: string[] = [];
  private lastSettledDay = 0;
  private totalOnTimePayments = 0;

  constructor() {
    this.banks = [
      {
        id: 'bank_uvnb',
        name: 'Urbanverse National Bank',
        shortCode: 'UVNB',
        hqSettlementId: 'vice_bay_city',
        savingsApy: 0.038,
        baseLoanApr: 0.064,
        branchCount: 14,
        atmCount: 68,
        simulatedCustomerCount: 215_000,
        simulatedDepositsM: 1420,
      },
      {
        id: 'bank_vbct',
        name: 'Vice Bay Commercial Trust',
        shortCode: 'VBCT',
        hqSettlementId: 'vice_bay_city',
        savingsApy: 0.041,
        baseLoanApr: 0.069,
        branchCount: 9,
        atmCount: 42,
        simulatedCustomerCount: 112_000,
        simulatedDepositsM: 980,
      },
      {
        id: 'bank_mrb',
        name: 'Metrovale Reserve Bank',
        shortCode: 'MRB',
        hqSettlementId: 'metrovale_city',
        savingsApy: 0.036,
        baseLoanApr: 0.061,
        branchCount: 12,
        atmCount: 55,
        simulatedCustomerCount: 184_000,
        simulatedDepositsM: 1680,
      },
      {
        id: 'bank_prmc',
        name: 'Port Royale Maritime Credit',
        shortCode: 'PRMC',
        hqSettlementId: 'port_royale_harbor',
        savingsApy: 0.034,
        baseLoanApr: 0.067,
        branchCount: 6,
        atmCount: 24,
        simulatedCustomerCount: 64_000,
        simulatedDepositsM: 430,
      },
    ];

    this.atms = [
      { id: 'atm_vb_ocean', bankId: 'bank_uvnb', settlementId: 'vice_bay_city', label: 'Ocean Drive Plaza ATM', dailyWithdrawLimit: 5000, cashAvailable: 42000, isOnline: true },
      { id: 'atm_vb_coral', bankId: 'bank_vbct', settlementId: 'vice_bay_city', label: 'Coral Galleria Arcade ATM', dailyWithdrawLimit: 4000, cashAvailable: 28500, isOnline: true },
      { id: 'atm_sr_maple', bankId: 'bank_uvnb', settlementId: 'sunridge_hills', label: 'Sunridge Maple Market ATM', dailyWithdrawLimit: 3000, cashAvailable: 19000, isOnline: true },
      { id: 'atm_mv_core', bankId: 'bank_mrb', settlementId: 'metrovale_city', label: 'Metrovale Financial Core ATM', dailyWithdrawLimit: 6000, cashAvailable: 61000, isOnline: true },
      { id: 'atm_pr_dock', bankId: 'bank_prmc', settlementId: 'port_royale_harbor', label: 'Port Royale Marina Pier ATM', dailyWithdrawLimit: 3500, cashAvailable: 22000, isOnline: true },
      { id: 'atm_zl_causeway', bankId: 'bank_mrb', settlementId: 'zenith_lake', label: 'Zenith Lake Townhouse ATM', dailyWithdrawLimit: 3500, cashAvailable: 17500, isOnline: true },
    ];
  }

  private recordActivity(entry: BankActivityEntry): boolean {
    if (this.processedTxIds.has(entry.txId)) return false;
    this.processedTxIds.add(entry.txId);
    this.processedTxOrder.push(entry.txId);
    if (this.processedTxOrder.length > MAX_TX_IDS) {
      const oldest = this.processedTxOrder.shift();
      if (oldest) this.processedTxIds.delete(oldest);
    }
    this.recentActivity.unshift(entry);
    if (this.recentActivity.length > MAX_ACTIVITY) {
      this.recentActivity.length = MAX_ACTIVITY;
    }
    return true;
  }

  private pushNotification(day: number, kind: BankNotification['kind'], message: string): void {
    const id = `bnote_${day}_${kind}_${message.slice(0, 18)}`;
    if (this.notifications.some((n) => n.id === id)) return;
    this.notifications.unshift({ id, day, kind, message });
    if (this.notifications.length > MAX_NOTIFICATIONS) {
      this.notifications.length = MAX_NOTIFICATIONS;
    }
  }

  public getBanks(): FictionalBank[] {
    return this.banks.map((b) => ({ ...b }));
  }

  public getAtms(): AtmTerminal[] {
    return this.atms.map((a) => ({ ...a }));
  }

  public getAccounts(primaryBankBalance: number): BankAccount102[] {
    return [
      {
        id: 'acct_uvnb_current',
        bankId: 'bank_uvnb',
        type: 'current',
        label: 'Primary Checking (Synced)',
        balance: Math.max(0, Math.round(primaryBankBalance)),
        apy: 0.005,
        isPrimaryStoreSynced: true,
      },
      {
        id: 'acct_vbct_savings',
        bankId: 'bank_vbct',
        type: 'savings',
        label: 'High-Yield Savings',
        balance: round2(this.savingsBalance),
        apy: 0.041,
        isPrimaryStoreSynced: false,
      },
      {
        id: 'acct_mrb_business',
        bankId: 'bank_mrb',
        type: 'business',
        label: 'Commercial Reserve',
        balance: round2(this.businessAccountBalance),
        apy: 0.022,
        isPrimaryStoreSynced: false,
      },
    ];
  }

  public getCreditScore(): number {
    return this.creditScore;
  }

  public getCreditRatingLabel(): string {
    if (this.creditScore >= 760) return 'Excellent';
    if (this.creditScore >= 700) return 'Very Good';
    if (this.creditScore >= 640) return 'Good';
    if (this.creditScore >= 580) return 'Fair';
    return 'Needs Improvement';
  }

  public getLoanPresets() {
    return LOAN_PRESETS;
  }

  public getLoans(): LoanRecord102[] {
    return this.loans.map((l) => ({ ...l }));
  }

  public getActiveDebtTotal(): number {
    return round2(
      this.loans
        .filter((l) => l.status !== 'paid_off')
        .reduce((acc, l) => acc + l.remainingPrincipal, 0)
    );
  }

  public getRecentActivity(): BankActivityEntry[] {
    return [...this.recentActivity];
  }

  public getNotifications(): BankNotification[] {
    return [...this.notifications];
  }

  public changeSimulatedPin(
    currentPin: string,
    newPin: string,
    day: number
  ): { ok: boolean; message: string } {
    if (!/^\d{4}$/.test(newPin)) {
      return { ok: false, message: 'Simulated ATM PIN must be exactly 4 digits.' };
    }
    if (simPinDigest(currentPin) !== this.pinCheckHash) {
      this.pinLockedAttempts += 1;
      return { ok: false, message: 'Current simulated PIN does not match (default is 1234).' };
    }
    this.pinCheckHash = simPinDigest(newPin);
    this.pinLockedAttempts = 0;
    this.pushNotification(day, 'info', 'Simulated ATM PIN updated.');
    return { ok: true, message: 'Simulated ATM PIN updated successfully.' };
  }

  public transferBetweenPlayerAccounts(
    direction: 'primary_to_savings' | 'savings_to_primary' | 'primary_to_business' | 'business_to_primary',
    amount: number,
    currentPrimaryBalance: number,
    day: number,
    txId?: string
  ): { ok: boolean; primaryDelta: number; message: string } {
    const valid = Math.floor(amount);
    if (!Number.isFinite(valid) || valid <= 0) {
      return { ok: false, primaryDelta: 0, message: 'Enter a positive transfer amount.' };
    }
    const resolvedTxId = txId ?? `bank_xfer_${direction}_${valid}_d${day}_${this.processedTxOrder.length}`;
    if (this.processedTxIds.has(resolvedTxId)) {
      return { ok: false, primaryDelta: 0, message: 'Duplicate transfer ignored.' };
    }

    if (direction === 'primary_to_savings') {
      if (valid > currentPrimaryBalance) return { ok: false, primaryDelta: 0, message: 'Insufficient checking balance.' };
      this.savingsBalance = round2(this.savingsBalance + valid);
      this.recordActivity({ txId: resolvedTxId, day, channel: 'digital', bankId: 'bank_vbct', amount: -valid, description: `Moved $${valid.toLocaleString()} to High-Yield Savings` });
      return { ok: true, primaryDelta: -valid, message: `Transferred $${valid.toLocaleString()} to savings.` };
    }
    if (direction === 'savings_to_primary') {
      if (valid > this.savingsBalance) return { ok: false, primaryDelta: 0, message: 'Insufficient savings balance.' };
      this.savingsBalance = round2(this.savingsBalance - valid);
      this.recordActivity({ txId: resolvedTxId, day, channel: 'digital', bankId: 'bank_vbct', amount: valid, description: `Moved $${valid.toLocaleString()} from High-Yield Savings` });
      return { ok: true, primaryDelta: valid, message: `Transferred $${valid.toLocaleString()} to checking.` };
    }
    if (direction === 'primary_to_business') {
      if (valid > currentPrimaryBalance) return { ok: false, primaryDelta: 0, message: 'Insufficient checking balance.' };
      this.businessAccountBalance = round2(this.businessAccountBalance + valid);
      this.recordActivity({ txId: resolvedTxId, day, channel: 'digital', bankId: 'bank_mrb', amount: -valid, description: `Funded Commercial Reserve with $${valid.toLocaleString()}` });
      return { ok: true, primaryDelta: -valid, message: `Transferred $${valid.toLocaleString()} to business account.` };
    }
    if (valid > this.businessAccountBalance) {
      return { ok: false, primaryDelta: 0, message: 'Insufficient commercial reserve balance.' };
    }
    this.businessAccountBalance = round2(this.businessAccountBalance - valid);
    this.recordActivity({ txId: resolvedTxId, day, channel: 'digital', bankId: 'bank_mrb', amount: valid, description: `Withdrew $${valid.toLocaleString()} from Commercial Reserve` });
    return { ok: true, primaryDelta: valid, message: `Transferred $${valid.toLocaleString()} to checking.` };
  }

  public recordAtmAction(
    atmId: string,
    kind: 'withdraw' | 'deposit',
    amount: number,
    day: number,
    txId?: string
  ): { ok: boolean; message: string } {
    const atm = this.atms.find((a) => a.id === atmId);
    const valid = Math.floor(amount);
    if (!atm || !atm.isOnline || valid <= 0) {
      return { ok: false, message: 'ATM unavailable or invalid amount.' };
    }
    if (kind === 'withdraw' && valid > atm.dailyWithdrawLimit) {
      return { ok: false, message: `Exceeds ATM limit ($${atm.dailyWithdrawLimit.toLocaleString()}).` };
    }
    if (kind === 'withdraw' && valid > atm.cashAvailable) {
      return { ok: false, message: 'ATM cash cassette low.' };
    }
    const resolvedTxId = txId ?? `atm_${kind}_${atmId}_${valid}_d${day}_${this.processedTxOrder.length}`;
    if (!this.recordActivity({
      txId: resolvedTxId,
      day,
      channel: 'atm',
      bankId: atm.bankId,
      amount: kind === 'deposit' ? valid : -valid,
      description: `ATM ${kind === 'deposit' ? 'deposit' : 'withdrawal'} at ${atm.label}`,
    })) {
      return { ok: false, message: 'Duplicate ATM transaction rejected.' };
    }
    atm.cashAvailable += kind === 'deposit' ? valid : -valid;
    return { ok: true, message: `ATM ${kind} logged ($${valid.toLocaleString()}).` };
  }

  public applyForLoan(
    type: LoanType102,
    principal: number,
    bankId: string,
    day: number,
    centralPolicyRate = 0.045
  ): { ok: boolean; loan?: LoanRecord102; message: string } {
    const preset = LOAN_PRESETS[type];
    const bank = this.banks.find((b) => b.id === bankId) ?? this.banks[0];
    const cleanAmount = Math.floor(principal);
    if (!preset || cleanAmount < preset.minAmount || cleanAmount > preset.maxAmount) {
      return {
        ok: false,
        message: `${type} loan must be between $${preset.minAmount.toLocaleString()} and $${preset.maxAmount.toLocaleString()}.`,
      };
    }
    if (this.creditScore < preset.minCredit) {
      return {
        ok: false,
        message: `Credit score ${this.creditScore} below ${preset.minCredit} minimum for ${type} loan.`,
      };
    }
    const activeLoansCount = this.loans.filter((l) => l.status !== 'paid_off').length;
    if (activeLoansCount >= 4) {
      return { ok: false, message: 'Maximum of 4 simultaneous active loans reached.' };
    }

    const creditDiscount = this.creditScore >= 740 ? -0.008 : this.creditScore < 620 ? 0.015 : 0;
    const apr = round2(clamp(bank.baseLoanApr + preset.baseAprSpread + (centralPolicyRate - 0.045) + creditDiscount, 0.032, 0.165));
    const dailyPayment = computeDailyAmortizedPayment(cleanAmount, apr, preset.defaultTermDays);
    const loan: LoanRecord102 = {
      id: `loan_${type}_${day}_${this.loans.length + 1}`,
      bankId: bank.id,
      type,
      principalOriginal: cleanAmount,
      remainingPrincipal: cleanAmount,
      annualInterestRate: apr,
      termDays: preset.defaultTermDays,
      dailyPayment,
      daysElapsed: 0,
      missedPayments: 0,
      nextDueDay: day + 1,
      status: 'active',
    };
    this.loans.push(loan);
    this.creditScore = Math.max(300, this.creditScore - 4); // small credit inquiry dip
    this.recordActivity({
      txId: `loan_disb_${loan.id}`,
      day,
      channel: 'loan',
      bankId: bank.id,
      amount: cleanAmount,
      description: `${type.toUpperCase()} loan disbursed (${(apr * 100).toFixed(2)}% APR)`,
    });
    this.pushNotification(day, 'payment', `Approved $${cleanAmount.toLocaleString()} ${type} loan ($${dailyPayment.toLocaleString()}/day).`);
    return {
      ok: true,
      loan,
      message: `Approved $${cleanAmount.toLocaleString()} ${type} loan at ${(apr * 100).toFixed(2)}% APR.`,
    };
  }

  public makeLoanPayment(
    loanId: string,
    amount: number,
    availableFunds: number,
    day: number,
    txId?: string
  ): { ok: boolean; paidAmount: number; paidOff: boolean; message: string } {
    const loan = this.loans.find((l) => l.id === loanId);
    if (!loan || loan.status === 'paid_off') {
      return { ok: false, paidAmount: 0, paidOff: false, message: 'Loan not found or already repaid.' };
    }
    const clean = round2(Math.min(Math.max(0, amount), loan.remainingPrincipal));
    if (clean <= 0 || clean > availableFunds) {
      return { ok: false, paidAmount: 0, paidOff: false, message: 'Insufficient funds for loan payment.' };
    }
    const resolvedTxId = txId ?? `loan_pay_${loan.id}_${Math.round(clean * 100)}_d${day}_${this.processedTxOrder.length}`;
    if (!this.recordActivity({
      txId: resolvedTxId,
      day,
      channel: 'loan',
      bankId: loan.bankId,
      amount: -clean,
      description: `Loan payment toward ${loan.type} (${loan.id})`,
    })) {
      return { ok: false, paidAmount: 0, paidOff: false, message: 'Duplicate loan payment ignored.' };
    }

    loan.remainingPrincipal = round2(Math.max(0, loan.remainingPrincipal - clean));
    this.totalOnTimePayments += 1;
    const paidOff = loan.remainingPrincipal <= 0.01;
    if (paidOff) {
      loan.remainingPrincipal = 0;
      loan.status = 'paid_off';
      this.creditScore = Math.min(850, this.creditScore + 14);
      this.pushNotification(day, 'credit', `Loan paid off! Credit score improved to ${this.creditScore}.`);
    } else {
      loan.status = 'active';
      this.creditScore = Math.min(850, this.creditScore + 3);
    }
    return {
      ok: true,
      paidAmount: clean,
      paidOff,
      message: paidOff
        ? `${loan.type} loan paid off in full!`
        : `Paid $${clean.toLocaleString()} toward ${loan.type} loan ($${loan.remainingPrincipal.toLocaleString()} remaining).`,
    };
  }

  public stepBankingDay(
    dayNumber: number,
    primaryBankBalance: number
  ): { settled: boolean; interestEarned: number; totalAutoDue: number; missedCount: number } {
    if (dayNumber <= this.lastSettledDay) {
      return { settled: false, interestEarned: 0, totalAutoDue: 0, missedCount: 0 };
    }
    this.lastSettledDay = dayNumber;

    // 1. Apply simulated daily savings & commercial reserve interest
    const savInterest = round2(this.savingsBalance * (0.041 / 365));
    const bizInterest = round2(this.businessAccountBalance * (0.022 / 365));
    this.savingsBalance = round2(this.savingsBalance + savInterest);
    this.businessAccountBalance = round2(this.businessAccountBalance + bizInterest);
    const interestEarned = round2(savInterest + bizInterest);
    if (interestEarned >= 0.5) {
      this.recordActivity({
        txId: `int_d${dayNumber}`,
        day: dayNumber,
        channel: 'interest',
        bankId: 'bank_vbct',
        amount: interestEarned,
        description: `Daily simulated deposit interest earned`,
      });
    }

    // 2. Advance loan schedules (auto-collect due amounts only if affordable without negative balances)
    let totalAutoDue = 0;
    let missedCount = 0;
    let available = Math.max(0, primaryBankBalance);
    for (const loan of this.loans) {
      if (loan.status === 'paid_off') continue;
      loan.daysElapsed += 1;
      const dailyInterest = round2(loan.remainingPrincipal * (loan.annualInterestRate / 365));
      const due = round2(Math.min(loan.remainingPrincipal + dailyInterest, loan.dailyPayment));
      loan.nextDueDay = dayNumber + 1;

      if (available >= due) {
        available -= due;
        totalAutoDue = round2(totalAutoDue + due);
        const principalPaid = Math.max(0, due - dailyInterest);
        loan.remainingPrincipal = round2(Math.max(0, loan.remainingPrincipal - principalPaid));
        this.totalOnTimePayments += 1;
        loan.status = loan.remainingPrincipal <= 0.01 ? 'paid_off' : 'active';
        if (loan.status === 'paid_off') {
          loan.remainingPrincipal = 0;
          this.creditScore = Math.min(850, this.creditScore + 12);
        } else if (dayNumber % 3 === 0) {
          this.creditScore = Math.min(850, this.creditScore + 1);
        }
        this.recordActivity({
          txId: `auto_loan_${loan.id}_d${dayNumber}`,
          day: dayNumber,
          channel: 'loan',
          bankId: loan.bankId,
          amount: -due,
          description: `Scheduled ${loan.type} loan payment`,
        });
      } else {
        loan.missedPayments += 1;
        loan.status = 'delinquent';
        loan.remainingPrincipal = round2(loan.remainingPrincipal + dailyInterest);
        missedCount += 1;
        this.creditScore = Math.max(300, this.creditScore - 16);
        this.pushNotification(
          dayNumber,
          'warning',
          `Missed $${due.toFixed(0)} payment on ${loan.type} loan. Credit score now ${this.creditScore}.`
        );
      }
    }

    return { settled: true, interestEarned, totalAutoDue, missedCount };
  }

  public getNpcBankingAggregate() {
    const totalCustomers = this.banks.reduce((a, b) => a + b.simulatedCustomerCount, 0);
    const totalDepositsM = this.banks.reduce((a, b) => a + b.simulatedDepositsM, 0);
    return {
      bankCount: this.banks.length,
      atmCount: this.atms.length,
      simulatedCustomers: totalCustomers,
      simulatedDepositsM: totalDepositsM,
      note: 'Background NPC/business deposits are statistically simulated; player checking & loans use live balances.',
    };
  }

  public exportSnapshot(): BankingSnapshotP102 {
    return {
      version: 1,
      savingsBalance: this.savingsBalance,
      businessAccountBalance: this.businessAccountBalance,
      creditScore: this.creditScore,
      pinCheckHash: this.pinCheckHash,
      pinLockedAttempts: this.pinLockedAttempts,
      loans: this.loans.map((l) => ({ ...l })),
      recentActivity: this.recentActivity.slice(0, MAX_ACTIVITY).map((a) => ({ ...a })),
      notifications: this.notifications.slice(0, MAX_NOTIFICATIONS).map((n) => ({ ...n })),
      processedTxIds: this.processedTxOrder.slice(-MAX_TX_IDS),
      lastSettledDay: this.lastSettledDay,
      totalOnTimePayments: this.totalOnTimePayments,
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<BankingSnapshotP102>;
    if (snap.version !== 1) return false;
    if (typeof snap.savingsBalance === 'number' && Number.isFinite(snap.savingsBalance)) {
      this.savingsBalance = Math.max(0, round2(snap.savingsBalance));
    }
    if (typeof snap.businessAccountBalance === 'number' && Number.isFinite(snap.businessAccountBalance)) {
      this.businessAccountBalance = Math.max(0, round2(snap.businessAccountBalance));
    }
    if (typeof snap.creditScore === 'number' && Number.isFinite(snap.creditScore)) {
      this.creditScore = Math.round(clamp(snap.creditScore, 300, 850));
    }
    if (typeof snap.pinCheckHash === 'string' && snap.pinCheckHash.startsWith('pin_')) {
      this.pinCheckHash = snap.pinCheckHash;
    }
    if (typeof snap.pinLockedAttempts === 'number' && Number.isFinite(snap.pinLockedAttempts)) {
      this.pinLockedAttempts = Math.max(0, Math.floor(snap.pinLockedAttempts));
    }
    if (Array.isArray(snap.loans)) {
      this.loans = snap.loans
        .filter(
          (l): l is LoanRecord102 =>
            !!l &&
            typeof l.id === 'string' &&
            ALL_5_LOAN_TYPES.includes(l.type) &&
            typeof l.remainingPrincipal === 'number' &&
            Number.isFinite(l.remainingPrincipal) &&
            l.remainingPrincipal >= 0
        )
        .map((l) => ({ ...l }));
    }
    if (Array.isArray(snap.recentActivity)) {
      this.recentActivity = snap.recentActivity
        .filter((a): a is BankActivityEntry => !!a && typeof a.txId === 'string' && typeof a.amount === 'number' && Number.isFinite(a.amount))
        .slice(0, MAX_ACTIVITY);
    }
    if (Array.isArray(snap.notifications)) {
      this.notifications = snap.notifications
        .filter((n): n is BankNotification => !!n && typeof n.id === 'string' && typeof n.message === 'string')
        .slice(0, MAX_NOTIFICATIONS);
    }
    if (Array.isArray(snap.processedTxIds)) {
      this.processedTxIds.clear();
      this.processedTxOrder = [];
      for (const id of snap.processedTxIds.slice(-MAX_TX_IDS)) {
        if (typeof id === 'string' && id.length > 0 && !this.processedTxIds.has(id)) {
          this.processedTxIds.add(id);
          this.processedTxOrder.push(id);
        }
      }
    }
    if (typeof snap.lastSettledDay === 'number' && Number.isFinite(snap.lastSettledDay)) {
      this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    }
    if (typeof snap.totalOnTimePayments === 'number' && Number.isFinite(snap.totalOnTimePayments)) {
      this.totalOnTimePayments = Math.max(0, Math.floor(snap.totalOnTimePayments));
    }
    return true;
  }
}
