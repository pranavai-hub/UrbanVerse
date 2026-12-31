import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 116 — ADVANCED INTERNET, TELECOMMUNICATIONS & DIGITAL CONNECTIVITY
// Fictional mobile towers, 4G/5G zones, ISPs, fibre exchanges, data centres,
// outages, and in-game smartphone messaging/calls/notifications.
// ============================================================================

export type TelecomFacilityType116 =
  | 'mobile_tower'
  | '5g_base_station'
  | 'isp_hq'
  | 'fibre_exchange'
  | 'data_centre'
  | 'satellite_station'
  | 'maintenance_centre';

export interface TelecomFacility116 {
  id: string;
  name: string;
  type: TelecomFacilityType116;
  settlementId: PopulationSettlementId;
  band: '5G' | '4G LTE' | 'Fibre' | 'Satellite';
  capacityGbps: number;
  utilizationPct: number;
  conditionPct: number;
  online: boolean;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface IspPlan116 {
  id: string;
  providerName: string;
  planName: string;
  tier: 'residential' | 'mobile_5g' | 'business_fibre';
  speedMbps: number;
  pricePerTerm: number;
  coveragePct: number;
}

export interface PhoneMessage116 {
  id: string;
  from: string;
  role: string;
  text: string;
  timeLabel: string;
  unread: boolean;
}

export interface PhoneCallLog116 {
  id: string;
  contactName: string;
  direction: 'incoming' | 'outgoing';
  durationSec: number;
  timeLabel: string;
}

export interface NetworkOutage116 {
  outageId: string;
  zoneLabel: string;
  cause: 'fibre_cut' | 'congestion' | 'tower_maintenance' | 'weather_interference';
  stage: 'detected' | 'crew_assigned' | 'restoring' | 'restored';
  day: number;
}

export interface TelecomSnapshotP116 {
  version: 1;
  lastSettledDay: number;
  msgSeq: number;
  callSeq: number;
  outageSeq: number;
  activePlanId: string;
  facilities: Array<{ id: string; conditionPct: number; online: boolean }>;
  messages: PhoneMessage116[];
  calls: PhoneCallLog116[];
  outages: NetworkOutage116[];
}

export class TelecomConnectivityPhase116 {
  private facilities: TelecomFacility116[] = [];
  private plans: IspPlan116[] = [];
  private messages: PhoneMessage116[] = [];
  private calls: PhoneCallLog116[] = [];
  private outages: NetworkOutage116[] = [];
  private activePlanId = 'isp_vicewave_5g';
  private lastSettledDay = 0;
  private msgSeq = 4;
  private callSeq = 3;
  private outageSeq = 1;

  constructor() {
    this.seedFacilities();
    this.seedPlans();
    this.seedComms();
  }

  private seedFacilities(): void {
    this.facilities = [
      { id: 'tel_vb_5g_core', name: 'Ocean Drive 5G Macro Base Station', type: '5g_base_station', settlementId: 'vice_bay_city', band: '5G', capacityGbps: 45, utilizationPct: 58, conditionPct: 96, online: true, lodTier: 'nearby_detailed' },
      { id: 'tel_vb_isp_hq', name: 'ViceWave Telecom Headquarters', type: 'isp_hq', settlementId: 'vice_bay_city', band: 'Fibre', capacityGbps: 120, utilizationPct: 62, conditionPct: 95, online: true, lodTier: 'nearby_detailed' },
      { id: 'tel_mv_datacentre', name: 'Metrovale Cloud & Tier-IV Data Centre', type: 'data_centre', settlementId: 'metrovale_city', band: 'Fibre', capacityGbps: 400, utilizationPct: 68, conditionPct: 97, online: true, lodTier: 'regional_aggregated' },
      { id: 'tel_mv_exchange', name: 'Metrovale Central Fibre Exchange', type: 'fibre_exchange', settlementId: 'metrovale_city', band: 'Fibre', capacityGbps: 180, utilizationPct: 64, conditionPct: 93, online: true, lodTier: 'regional_aggregated' },
      { id: 'tel_fp_sat', name: 'Frostpeak Ridge Satellite Uplink Station', type: 'satellite_station', settlementId: 'frostpeak_mountains', band: 'Satellite', capacityGbps: 24, utilizationPct: 41, conditionPct: 91, online: true, lodTier: 'distant_statistical' },
      { id: 'tel_ir_tower', name: 'Ironridge Industrial 4G/5G Tower', type: 'mobile_tower', settlementId: 'ironridge_industrial', band: '4G LTE', capacityGbps: 18, utilizationPct: 54, conditionPct: 89, online: true, lodTier: 'regional_aggregated' },
      { id: 'tel_pr_maint', name: 'Port Royale Subsea Fibre Maintenance Hub', type: 'maintenance_centre', settlementId: 'port_royale_harbor', band: 'Fibre', capacityGbps: 90, utilizationPct: 49, conditionPct: 92, online: true, lodTier: 'distant_statistical' },
    ];
  }

  private seedPlans(): void {
    this.plans = [
      { id: 'isp_vicewave_5g', providerName: 'ViceWave Telecom', planName: 'Coastal 5G Unlimited', tier: 'mobile_5g', speedMbps: 420, pricePerTerm: 35, coveragePct: 96 },
      { id: 'isp_metrofibre_home', providerName: 'MetroFibre Digital', planName: 'Home Gigabit Fibre', tier: 'residential', speedMbps: 1000, pricePerTerm: 55, coveragePct: 91 },
      { id: 'isp_apexlink_pro', providerName: 'ApexLink Satellite', planName: 'Island Business Link', tier: 'business_fibre', speedMbps: 1500, pricePerTerm: 95, coveragePct: 99 },
    ];
  }

  private seedComms(): void {
    this.messages = [
      { id: 'MSG-0001', from: 'Celeste Morgan', role: 'Partner & Co-Lead', text: 'Meet near Ocean Drive when you wrap up your shift — espresso is on me.', timeLabel: '14:20', unread: true },
      { id: 'MSG-0002', from: 'Vice Bay City Hall', role: 'Civic Notice', text: 'Solar incentives & bike corridor consultations are open this week.', timeLabel: '11:05', unread: false },
      { id: 'MSG-0003', from: 'ViceWave Telecom', role: 'Carrier Alert', text: 'Your 5G Unlimited plan is active across Vice Bay and Metrovale.', timeLabel: '09:00', unread: false },
    ];
    this.calls = [
      { id: 'CAL-0001', contactName: 'Celeste Morgan', direction: 'incoming', durationSec: 94, timeLabel: '12:40' },
      { id: 'CAL-0002', contactName: 'Vice Bay Hospital Desk', direction: 'outgoing', durationSec: 48, timeLabel: '10:15' },
    ];
  }

  public getFacilities(): TelecomFacility116[] {
    return this.facilities.map((f) => ({ ...f }));
  }

  public getPlans(): IspPlan116[] {
    return this.plans.map((p) => ({ ...p }));
  }

  public getMessages(): PhoneMessage116[] {
    return this.messages.map((m) => ({ ...m }));
  }

  public getCalls(): PhoneCallLog116[] {
    return this.calls.map((c) => ({ ...c }));
  }

  public getOutages(): NetworkOutage116[] {
    return this.outages.map((o) => ({ ...o }));
  }

  public getActivePlan(): IspPlan116 {
    return this.plans.find((p) => p.id === this.activePlanId) ?? this.plans[0];
  }

  public computeSignalState(district = 'Vice Bay', weather = 'clear') {
    const activeOutages = this.outages.filter((o) => o.stage !== 'restored').length;
    const isRemote = /frostpeak|evergreen|frontier/i.test(district);
    const weatherPenalty = weather === 'storm' ? 18 : weather === 'heavy_rain' ? 10 : 0;
    const baseSignal = isRemote ? 78 : 96;
    const signalPct = Math.max(25, baseSignal - weatherPenalty - activeOutages * 14);
    const generation: '5G' | '4G LTE' | '3G' = signalPct >= 70 && !isRemote ? '5G' : signalPct >= 45 ? '4G LTE' : '3G';
    return {
      generation,
      signalPct,
      bars: signalPct >= 80 ? 4 : signalPct >= 60 ? 3 : signalPct >= 40 ? 2 : 1,
      activeOutages,
      status: activeOutages > 0 ? 'Degraded' : 'Optimal',
    };
  }

  public subscribePlan(planId: string, availableFunds: number): { ok: boolean; fee: number; message: string } {
    const plan = this.plans.find((p) => p.id === planId);
    if (!plan) return { ok: false, fee: 0, message: 'Internet plan not found.' };
    if (plan.id === this.activePlanId) return { ok: false, fee: 0, message: `${plan.planName} is already active.` };
    if (availableFunds < plan.pricePerTerm) return { ok: false, fee: 0, message: `Insufficient funds ($${plan.pricePerTerm} needed).` };
    this.activePlanId = plan.id;
    this.sendMessage(plan.providerName, 'Carrier Alert', `Switched to ${plan.planName} (${plan.speedMbps} Mbps).`, 'Now');
    return { ok: true, fee: plan.pricePerTerm, message: `Activated ${plan.providerName} ${plan.planName} ($${plan.pricePerTerm}).` };
  }

  public sendMessage(from: string, role: string, text: string, timeLabel = 'Now'): PhoneMessage116 {
    const msg: PhoneMessage116 = {
      id: `MSG-${String(this.msgSeq++).padStart(4, '0')}`,
      from: from.trim() || 'Player',
      role,
      text: text.trim() || 'On my way!',
      timeLabel,
      unread: from !== 'You',
    };
    this.messages.unshift(msg);
    if (this.messages.length > 30) this.messages.length = 30;
    return msg;
  }

  public logCall(contactName: string, direction: 'incoming' | 'outgoing' = 'outgoing', timeLabel = 'Now'): PhoneCallLog116 {
    const call: PhoneCallLog116 = {
      id: `CAL-${String(this.callSeq++).padStart(4, '0')}`,
      contactName: contactName.trim() || 'Celeste Morgan',
      direction,
      durationSec: 42,
      timeLabel,
    };
    this.calls.unshift(call);
    if (this.calls.length > 20) this.calls.length = 20;
    return call;
  }

  public reportOutage(zoneLabel: string, cause: NetworkOutage116['cause'], day: number): NetworkOutage116 {
    const o: NetworkOutage116 = {
      outageId: `NET-${String(this.outageSeq++).padStart(4, '0')}`,
      zoneLabel: zoneLabel.trim() || 'Westridge Tower Sector',
      cause,
      stage: 'detected',
      day,
    };
    this.outages.unshift(o);
    if (this.outages.length > 20) this.outages.length = 20;
    return o;
  }

  public advanceOutage(outageId: string): { ok: boolean; stage?: NetworkOutage116['stage']; message: string } {
    const o = this.outages.find((x) => x.outageId === outageId);
    if (!o) return { ok: false, message: 'Network outage not found.' };
    const order: NetworkOutage116['stage'][] = ['detected', 'crew_assigned', 'restoring', 'restored'];
    const idx = order.indexOf(o.stage);
    if (idx === -1 || idx >= order.length - 1) return { ok: false, stage: o.stage, message: 'Already restored.' };
    o.stage = order[idx + 1];
    return { ok: true, stage: o.stage, message: `${o.outageId} moved to ${o.stage.replace('_', ' ')}.` };
  }

  public stepTelecomDay(day: number): { settled: boolean; restoredOutages: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, restoredOutages: 0 };
    this.lastSettledDay = cleanDay;
    let restoredOutages = 0;
    for (const o of this.outages) {
      if (o.stage !== 'restored') {
        if (this.advanceOutage(o.outageId).stage === 'restored') restoredOutages += 1;
      }
    }
    return { settled: true, restoredOutages };
  }

  public getAuditSummary() {
    const sig = this.computeSignalState();
    return {
      facilityCount: this.facilities.length,
      ispCount: this.plans.length,
      activePlanName: this.getActivePlan().planName,
      unreadMessages: this.messages.filter((m) => m.unread).length,
      ...sig,
    };
  }

  public exportSnapshot(): TelecomSnapshotP116 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      msgSeq: this.msgSeq,
      callSeq: this.callSeq,
      outageSeq: this.outageSeq,
      activePlanId: this.activePlanId,
      facilities: this.facilities.map((f) => ({ id: f.id, conditionPct: f.conditionPct, online: f.online })),
      messages: this.messages.slice(0, 25).map((m) => ({ ...m })),
      calls: this.calls.slice(0, 15).map((c) => ({ ...c })),
      outages: this.outages.slice(0, 15).map((o) => ({ ...o })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<TelecomSnapshotP116>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.msgSeq === 'number') this.msgSeq = Math.max(1, Math.floor(snap.msgSeq));
    if (typeof snap.callSeq === 'number') this.callSeq = Math.max(1, Math.floor(snap.callSeq));
    if (typeof snap.outageSeq === 'number') this.outageSeq = Math.max(1, Math.floor(snap.outageSeq));
    if (typeof snap.activePlanId === 'string') this.activePlanId = snap.activePlanId;
    if (Array.isArray(snap.facilities)) {
      for (const item of snap.facilities) {
        const target = this.facilities.find((f) => f.id === item.id);
        if (target) {
          target.conditionPct = Math.max(0, Math.min(100, item.conditionPct ?? target.conditionPct));
          target.online = Boolean(item.online ?? target.online);
        }
      }
    }
    if (Array.isArray(snap.messages)) this.messages = snap.messages.slice(0, 25);
    if (Array.isArray(snap.calls)) this.calls = snap.calls.slice(0, 15);
    if (Array.isArray(snap.outages)) this.outages = snap.outages.slice(0, 15);
    return true;
  }
}
