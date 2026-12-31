import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 117 — ADVANCED MEDIA, TELEVISION, NEWS & BROADCASTING ECOSYSTEM
// Event-driven fictional newsroom, TV channels, radio stations, newspapers,
// studios, and journalist schedules tied to actual simulated world events.
// ============================================================================

export type MediaFacilityType117 =
  | 'tv_station'
  | 'news_hq'
  | 'radio_studio'
  | 'newspaper_office'
  | 'digital_media'
  | 'podcast_studio';

export interface MediaFacility117 {
  id: string;
  name: string;
  type: MediaFacilityType117;
  settlementId: PopulationSettlementId;
  enterable: boolean;
  staffCount: number;
  adRevenuePerDay: number;
  revenueTotal: number;
}

export interface RadioStation117 {
  id: string;
  name: string;
  frequency: string;
  genre: string;
  host: string;
  currentProgram: string;
}

export interface NewsArticle117 {
  articleId: string;
  category: 'local' | 'weather' | 'business' | 'sports' | 'civic' | 'breaking';
  source: string;
  headline: string;
  summary: string;
  day: number;
}

export interface MediaSnapshotP117 {
  version: 1;
  lastSettledDay: number;
  newsSeq: number;
  activeRadioId: string;
  facilities: Array<{ id: string; revenueTotal: number }>;
  articles: NewsArticle117[];
}

export class MediaBroadcastPhase117 {
  private facilities: MediaFacility117[] = [];
  private radioStations: RadioStation117[] = [];
  private articles: NewsArticle117[] = [];
  private activeRadioId = 'rad_vb_pulse';
  private lastSettledDay = 0;
  private newsSeq = 1;

  constructor() {
    this.seedFacilities();
    this.seedRadio();
    this.seedInitialNews();
  }

  private seedFacilities(): void {
    this.facilities = [
      { id: 'med_vb_tv', name: 'Vice Bay 24 News & TV Broadcast HQ', type: 'tv_station', settlementId: 'vice_bay_city', enterable: true, staffCount: 44, adRevenuePerDay: 2200, revenueTotal: 64000 },
      { id: 'med_vb_radio', name: 'Coastal Pulse FM Studio', type: 'radio_studio', settlementId: 'vice_bay_city', enterable: true, staffCount: 16, adRevenuePerDay: 780, revenueTotal: 21500 },
      { id: 'med_vb_daily', name: 'The Vice Bay Chronicle Press', type: 'newspaper_office', settlementId: 'vice_bay_city', enterable: true, staffCount: 28, adRevenuePerDay: 1120, revenueTotal: 34800 },
      { id: 'med_mv_digital', name: 'Metrovale Tech & Business Wire', type: 'digital_media', settlementId: 'metrovale_city', enterable: true, staffCount: 22, adRevenuePerDay: 1540, revenueTotal: 46200 },
      { id: 'med_rv_podcast', name: 'Riverview Voices Podcast Hub', type: 'podcast_studio', settlementId: 'riverview_town', enterable: true, staffCount: 8, adRevenuePerDay: 340, revenueTotal: 8900 },
    ];
  }

  private seedRadio(): void {
    this.radioStations = [
      { id: 'rad_vb_pulse', name: 'Coastal Pulse FM', frequency: '98.4 FM', genre: 'News & Synth Pop', host: 'Maya Alvarez', currentProgram: 'Vice Bay Drive Live' },
      { id: 'rad_mv_biz', name: 'Metro Business Radio', frequency: '101.2 FM', genre: 'Markets & Tech', host: 'Julian Park', currentProgram: 'Island Markets Update' },
      { id: 'rad_vb_sports', name: 'Stadium Talk AM', frequency: '880 AM', genre: 'Sports & Fixtures', host: 'Devon Carter', currentProgram: 'Matchday Preview' },
      { id: 'rad_fp_alpine', name: 'Alpine Echo Radio', frequency: '105.7 FM', genre: 'Weather & Acoustic', host: 'Sonia Lind', currentProgram: 'Mountain Conditions' },
    ];
  }

  private seedInitialNews(): void {
    this.publishArticle('local', 'Vice Bay 24', 'Ocean Drive Welcomes New Municipal Services', 'Expanded medical intake, campus buses, and solar upgrades are now live across the island.', 0);
    this.publishArticle('business', 'Metrovale Wire', 'Regional Supply Chains Hold Steady', 'Warehouses, farms, and retail outlets across 17 settlements maintain healthy stock.', 0);
  }

  public getFacilities(): MediaFacility117[] {
    return this.facilities.map((f) => ({ ...f }));
  }

  public getRadioStations(): RadioStation117[] {
    return this.radioStations.map((r) => ({ ...r }));
  }

  public getActiveRadio(): RadioStation117 {
    return this.radioStations.find((r) => r.id === this.activeRadioId) ?? this.radioStations[0];
  }

  public setActiveRadio(stationId: string): RadioStation117 {
    const found = this.radioStations.find((r) => r.id === stationId);
    if (found) this.activeRadioId = found.id;
    return this.getActiveRadio();
  }

  public getArticles(): NewsArticle117[] {
    return this.articles.map((a) => ({ ...a }));
  }

  public publishArticle(
    category: NewsArticle117['category'],
    source: string,
    headline: string,
    summary: string,
    day: number
  ): NewsArticle117 {
    const article: NewsArticle117 = {
      articleId: `NEWS-${String(this.newsSeq++).padStart(4, '0')}`,
      category,
      source: source.trim() || 'Vice Bay 24',
      headline: headline.trim(),
      summary: summary.trim(),
      day,
    };
    this.articles.unshift(article);
    if (this.articles.length > 25) this.articles.length = 25;
    return article;
  }

  public stepMediaDay(day: number, weather = 'clear'): { settled: boolean; adRevenue: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, adRevenue: 0 };
    this.lastSettledDay = cleanDay;
    let adRevenue = 0;
    for (const f of this.facilities) {
      f.revenueTotal += f.adRevenuePerDay;
      adRevenue += f.adRevenuePerDay;
    }
    this.publishArticle(
      'weather',
      'Vice Bay 24 Weather',
      `Day ${cleanDay} Forecast: ${weather.replace(/_/g, ' ').toUpperCase()}`,
      `Regional transit, coastal ferries, and power grids calibrated for ${weather.replace(/_/g, ' ')} skies.`,
      cleanDay
    );
    return { settled: true, adRevenue };
  }

  public getAuditSummary() {
    return {
      facilityCount: this.facilities.length,
      radioCount: this.radioStations.length,
      articleCount: this.articles.length,
      totalRevenue: Math.round(this.facilities.reduce((a, f) => a + f.revenueTotal, 0)),
    };
  }

  public exportSnapshot(): MediaSnapshotP117 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      newsSeq: this.newsSeq,
      activeRadioId: this.activeRadioId,
      facilities: this.facilities.map((f) => ({ id: f.id, revenueTotal: f.revenueTotal })),
      articles: this.articles.slice(0, 20).map((a) => ({ ...a })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<MediaSnapshotP117>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.newsSeq === 'number') this.newsSeq = Math.max(1, Math.floor(snap.newsSeq));
    if (typeof snap.activeRadioId === 'string') this.activeRadioId = snap.activeRadioId;
    if (Array.isArray(snap.facilities)) {
      for (const item of snap.facilities) {
        const target = this.facilities.find((f) => f.id === item.id);
        if (target) target.revenueTotal = Math.max(0, item.revenueTotal ?? target.revenueTotal);
      }
    }
    if (Array.isArray(snap.articles) && snap.articles.length > 0) this.articles = snap.articles.slice(0, 20);
    return true;
  }
}
