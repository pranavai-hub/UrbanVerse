import { TelecomConnectivityPhase116, TelecomSnapshotP116 } from './telecomConnectivityPhase116';
import { MediaBroadcastPhase117, MediaSnapshotP117 } from './mediaBroadcastPhase117';
import { SportsEntertainmentPhase118, SportsSnapshotP118 } from './sportsEntertainmentPhase118';
import { PlayerInventoryPhase120, InventorySnapshotP120 } from './playerInventoryPhase120';

// ============================================================================
// UNIFIED PHASES 116–120 DIGITAL, MEDIA, SPORTS & PLAYER SYSTEMS COORDINATOR
// Wires real match outcomes from Phase 118 directly into Phase 117 News!
// Reuses existing characters ('phoenix'/'celeste') for Phase 119.
// Strictly stops at Phase 120 — NO Phase 121 code.
// ============================================================================

export const ECOSYSTEM_P116_120_STORAGE_KEY = 'urbanverse_ecosystem_p116_120_v1';

export interface EcosystemSnapshotP116To120 {
  version: 1;
  savedAtIso: string;
  currentDay: number;
  phase116: TelecomSnapshotP116;
  phase117: MediaSnapshotP117;
  phase118: SportsSnapshotP118;
  phase120: InventorySnapshotP120;
}

export class WorldEcosystemPhase116To120 {
  public readonly telecom = new TelecomConnectivityPhase116();
  public readonly media = new MediaBroadcastPhase117();
  public readonly sports = new SportsEntertainmentPhase118();
  public readonly inventory = new PlayerInventoryPhase120();

  private currentDay = 0;
  private loadedOnce = false;
  private lastTickHour = -1;

  public getCurrentDay(): number {
    return this.currentDay;
  }

  public observeGameClock(gameHour: number, options: { weather?: string } = {}): boolean {
    if (this.lastTickHour >= 0 && gameHour < this.lastTickHour && this.lastTickHour - gameHour > 12) {
      this.stepCultureDay(this.currentDay + 1, options);
      this.lastTickHour = gameHour;
      return true;
    }
    this.lastTickHour = gameHour;
    return false;
  }

  public stepCultureDay(targetDay: number, options: { weather?: string } = {}) {
    const cleanDay = Math.max(0, Math.floor(targetDay));
    if (cleanDay <= this.currentDay) {
      return { settled: false, day: this.currentDay, mediaRevenue: 0, restoredNetOutages: 0, matchHeadline: null as string | null };
    }
    this.currentDay = cleanDay;
    const p116 = this.telecom.stepTelecomDay(cleanDay);
    const p117 = this.media.stepMediaDay(cleanDay, options.weather ?? 'clear');
    const p118 = this.sports.stepSportsDay(cleanDay);

    let matchHeadline: string | null = null;
    if (p118.match) {
      matchHeadline = `${p118.match.homeTeam} vs ${p118.match.awayTeam}: ${p118.match.scoreLabel}`;
      this.media.publishArticle(
        'sports',
        'Stadium Talk AM',
        matchHeadline,
        `${p118.match.attendance.toLocaleString()} fans attended the Day ${cleanDay} ${p118.match.sport} fixture.`,
        cleanDay
      );
    }

    return {
      settled: true,
      day: cleanDay,
      mediaRevenue: p117.adRevenue,
      restoredNetOutages: p116.restoredOutages,
      matchHeadline,
    };
  }

  public getPhase116To120Audit() {
    return {
      phasesImplemented: [116, 117, 118, 119, 120],
      phase121Started: false,
      currentDay: this.currentDay,
      phase116: this.telecom.getAuditSummary(),
      phase117: this.media.getAuditSummary(),
      phase118: this.sports.getAuditSummary(),
      phase119: { playableCharacters: ['phoenix', 'celeste'] },
      phase120: this.inventory.getAuditSummary(),
    };
  }

  public exportSnapshot(): EcosystemSnapshotP116To120 {
    return {
      version: 1,
      savedAtIso: new Date().toISOString(),
      currentDay: this.currentDay,
      phase116: this.telecom.exportSnapshot(),
      phase117: this.media.exportSnapshot(),
      phase118: this.sports.exportSnapshot(),
      phase120: this.inventory.exportSnapshot(),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EcosystemSnapshotP116To120>;
    if (snap.version !== 1) return false;
    if (typeof snap.currentDay === 'number' && Number.isFinite(snap.currentDay)) {
      this.currentDay = Math.max(0, Math.floor(snap.currentDay));
    }
    const ok116 = this.telecom.importSnapshot(snap.phase116);
    const ok117 = this.media.importSnapshot(snap.phase117);
    const ok118 = this.sports.importSnapshot(snap.phase118);
    const ok120 = this.inventory.importSnapshot(snap.phase120);
    return ok116 || ok117 || ok118 || ok120;
  }

  public saveToLocalStorage(): boolean {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(ECOSYSTEM_P116_120_STORAGE_KEY, JSON.stringify(this.exportSnapshot()));
      return true;
    } catch {
      return false;
    }
  }

  public loadFromLocalStorageOnce(): boolean {
    if (this.loadedOnce) return false;
    this.loadedOnce = true;
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(ECOSYSTEM_P116_120_STORAGE_KEY);
      if (!raw) return false;
      return this.importSnapshot(JSON.parse(raw));
    } catch {
      return false;
    }
  }
}

let singletonP116To120: WorldEcosystemPhase116To120 | null = null;

export function getWorldEcosystemPhase116To120(): WorldEcosystemPhase116To120 {
  if (!singletonP116To120) {
    singletonP116To120 = new WorldEcosystemPhase116To120();
  }
  return singletonP116To120;
}
