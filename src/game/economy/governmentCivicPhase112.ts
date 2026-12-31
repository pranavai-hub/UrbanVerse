import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 112 — ADVANCED GOVERNMENT, ADMINISTRATION & PUBLIC SERVICES ECOSYSTEM
// Strictly fictional civic records, municipal services, public notices,
// 5-stage complaint workflow, and urban planning connected to city economy.
// ============================================================================

export type GovernmentBuildingType112 =
  | 'city_hall'
  | 'municipal_corporation'
  | 'district_office'
  | 'public_service_centre'
  | 'civil_registration'
  | 'tax_revenue_dept'
  | 'planning_authority'
  | 'public_info_office';

export type CivicServiceType112 =
  | 'property_registration'
  | 'business_registration'
  | 'public_certificate'
  | 'civil_record_sim'
  | 'info_request'
  | 'municipal_tax'
  | 'service_appointment';

export type ComplaintCategory112 =
  | 'damaged_road'
  | 'streetlight_failure'
  | 'water_supply'
  | 'waste_collection'
  | 'traffic_infra'
  | 'facility_maintenance';

export type ComplaintStage112 =
  | 'submitted'
  | 'categorised'
  | 'assigned'
  | 'investigating'
  | 'resolved';

export interface GovernmentOffice112 {
  id: string;
  name: string;
  type: GovernmentBuildingType112;
  settlementId: PopulationSettlementId;
  buildingId: string;
  enterable: boolean;
  desks: string[];
  staffCount: number;
  municipalVehicles: string[];
  activeRequests: number;
  budgetPerDay: number;
  revenueCollected: number;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface CivicServiceRequest112 {
  requestId: string;
  officeId: string;
  officeName: string;
  serviceType: CivicServiceType112;
  applicantName: string;
  summary: string;
  fee: number;
  status: 'received' | 'in_review' | 'approved';
  day: number;
}

export interface CivicComplaint112 {
  complaintId: string;
  category: ComplaintCategory112;
  department: string;
  districtLabel: string;
  description: string;
  stage: ComplaintStage112;
  day: number;
}

export interface PlanningProposal112 {
  proposalId: string;
  title: string;
  zoneLabel: string;
  estimatedBudget: number;
  status: 'public_consultation' | 'approved' | 'under_construction';
}

export interface GovernmentNotice112 {
  id: string;
  title: string;
  department: string;
  summary: string;
}

export interface GovernmentSnapshotP112 {
  version: 1;
  lastSettledDay: number;
  reqSeq: number;
  cmpSeq: number;
  civicTrustPct: number;
  offices: Array<{ id: string; revenueCollected: number; activeRequests: number }>;
  requests: CivicServiceRequest112[];
  complaints: CivicComplaint112[];
  proposals: PlanningProposal112[];
}

const COMPLAINT_DEPT_MAP: Record<ComplaintCategory112, string> = {
  damaged_road: 'Public Works & Roads',
  streetlight_failure: 'Municipal Electrical Services',
  water_supply: 'Water Supply Board',
  waste_collection: 'Sanitation & Recycling Dept',
  traffic_infra: 'Traffic Engineering Bureau',
  facility_maintenance: 'Civic Facilities Directorate',
};

const SERVICE_FEE_MAP: Record<CivicServiceType112, number> = {
  property_registration: 120,
  business_registration: 160,
  public_certificate: 25,
  civil_record_sim: 20,
  info_request: 0,
  municipal_tax: 95,
  service_appointment: 10,
};

const COMPLAINT_STAGE_ORDER: ComplaintStage112[] = [
  'submitted',
  'categorised',
  'assigned',
  'investigating',
  'resolved',
];

export class GovernmentCivicPhase112 {
  private offices: GovernmentOffice112[] = [];
  private requests: CivicServiceRequest112[] = [];
  private complaints: CivicComplaint112[] = [];
  private proposals: PlanningProposal112[] = [];
  private notices: GovernmentNotice112[] = [];
  private civicTrustPct = 82;
  private lastSettledDay = 0;
  private reqSeq = 1;
  private cmpSeq = 1;

  constructor() {
    this.seedOffices();
    this.seedProposalsAndNotices();
  }

  private seedOffices(): void {
    this.offices = [
      {
        id: 'gov_vb_city_hall',
        name: 'Vice Bay City Hall & Mayor Office',
        type: 'city_hall',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_city_hall',
        enterable: true,
        desks: ['Mayor Secretariat', 'Council Chamber', 'Public Complaint Counter', 'Civic Notices'],
        staffCount: 68,
        municipalVehicles: ['Official Sedan M-01', 'Inspection SUV M-04'],
        activeRequests: 14,
        budgetPerDay: 4200,
        revenueCollected: 94500,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'gov_vb_service_centre',
        name: 'Vice Bay Citizen Public Service Centre',
        type: 'public_service_centre',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_civic_desk',
        enterable: true,
        desks: ['Property Desk', 'Business Licensing', 'Certificate Counter', 'Appointments'],
        staffCount: 34,
        municipalVehicles: ['Service Van PS-11'],
        activeRequests: 22,
        budgetPerDay: 1450,
        revenueCollected: 38200,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'gov_vb_tax_dept',
        name: 'UrbanVerse Tax & Revenue Department',
        type: 'tax_revenue_dept',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_revenue',
        enterable: true,
        desks: ['Municipal Tax Counter', 'Commercial Filing', 'Refund Inquiry'],
        staffCount: 41,
        municipalVehicles: ['Field Audit Car TX-03'],
        activeRequests: 18,
        budgetPerDay: 1800,
        revenueCollected: 182400,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'gov_mv_municipal_corp',
        name: 'Metrovale Municipal Corporation',
        type: 'municipal_corporation',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_muni_corp',
        enterable: true,
        desks: ['Commissioner Desk', 'Ward 1–6 Office', 'Public Works Dispatch'],
        staffCount: 52,
        municipalVehicles: ['Public Works Truck PW-07', 'Road Inspector PW-09'],
        activeRequests: 11,
        budgetPerDay: 2900,
        revenueCollected: 67800,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'gov_rv_civil_reg',
        name: 'Riverview Civil Registration Office',
        type: 'civil_registration',
        settlementId: 'riverview_town',
        buildingId: 'bldg_rv_civil',
        enterable: true,
        desks: ['Simulated Civil Registry', 'Archival Certificates'],
        staffCount: 16,
        municipalVehicles: ['Courier EV CR-02'],
        activeRequests: 6,
        budgetPerDay: 620,
        revenueCollected: 11400,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'gov_vb_planning',
        name: 'Urban Planning & Development Authority',
        type: 'planning_authority',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_planning',
        enterable: true,
        desks: ['Zoning Review', 'Construction Permits', 'Transit Expansion'],
        staffCount: 29,
        municipalVehicles: ['Survey Van UP-05'],
        activeRequests: 9,
        budgetPerDay: 1650,
        revenueCollected: 41200,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'gov_fp_district',
        name: 'Frostpeak District Administration Office',
        type: 'district_office',
        settlementId: 'frostpeak_mountains',
        buildingId: 'bldg_fp_district',
        enterable: false,
        desks: ['Alpine Road Coordination', 'Public Info Desk'],
        staffCount: 12,
        municipalVehicles: ['Utility 4x4 FP-01'],
        activeRequests: 4,
        budgetPerDay: 480,
        revenueCollected: 7800,
        lodTier: 'distant_statistical',
      },
    ];
  }

  private seedProposalsAndNotices(): void {
    this.proposals = [
      { proposalId: 'PLN-001', title: 'Ocean Drive Protected Bike Corridor', zoneLabel: 'Vice Bay Coast', estimatedBudget: 120000, status: 'public_consultation' },
      { proposalId: 'PLN-002', title: 'Metrovale Rooftop Solar Mandate', zoneLabel: 'Metrovale Commercial', estimatedBudget: 240000, status: 'approved' },
      { proposalId: 'PLN-003', title: 'Riverview Stormwater Retention Park', zoneLabel: 'Riverview Basin', estimatedBudget: 185000, status: 'under_construction' },
    ];
    this.notices = [
      { id: 'NTC-01', title: 'Open Civic Budget Consultation', department: 'Mayor Office', summary: 'Residents may review fictional FY plans at City Hall.' },
      { id: 'NTC-02', title: 'Clean Energy Incentive Program', department: 'Planning Authority', summary: 'Rooftop solar commercial builds receive expedited permits.' },
      { id: 'NTC-03', title: 'Coastal Streetlight Inspection Week', department: 'Public Works', summary: 'Evening LED upgrades scheduled along Ocean Drive.' },
    ];
  }

  public getOffices(): GovernmentOffice112[] {
    return this.offices.map((o) => ({ ...o, desks: [...o.desks], municipalVehicles: [...o.municipalVehicles] }));
  }

  public getRequests(): CivicServiceRequest112[] {
    return this.requests.map((r) => ({ ...r }));
  }

  public getComplaints(): CivicComplaint112[] {
    return this.complaints.map((c) => ({ ...c }));
  }

  public getProposals(): PlanningProposal112[] {
    return this.proposals.map((p) => ({ ...p }));
  }

  public getNotices(): GovernmentNotice112[] {
    return this.notices.map((n) => ({ ...n }));
  }

  public submitServiceRequest(
    officeId: string,
    serviceType: CivicServiceType112,
    applicantName: string,
    summary: string,
    availableFunds: number,
    day: number
  ): { ok: boolean; request: CivicServiceRequest112 | null; fee: number; message: string } {
    const office = this.offices.find((o) => o.id === officeId);
    if (!office) return { ok: false, request: null, fee: 0, message: 'Government office not found.' };
    const fee = SERVICE_FEE_MAP[serviceType];
    if (availableFunds < fee) {
      return { ok: false, request: null, fee: 0, message: `Insufficient funds ($${fee} civic fee required).` };
    }
    office.revenueCollected += fee;
    office.activeRequests += 1;
    const request: CivicServiceRequest112 = {
      requestId: `CIV-${String(this.reqSeq++).padStart(4, '0')}`,
      officeId: office.id,
      officeName: office.name,
      serviceType,
      applicantName: applicantName.trim() || 'Phoenix Carter',
      summary: summary.trim() || `Fictional ${serviceType.replace(/_/g, ' ')} filing`,
      fee,
      status: 'received',
      day,
    };
    this.requests.unshift(request);
    if (this.requests.length > 25) this.requests.length = 25;
    return {
      ok: true,
      request,
      fee,
      message: `Filed ${request.requestId} at ${office.name}${fee > 0 ? ` ($${fee})` : ' (free)'}.`,
    };
  }

  public submitComplaint(
    category: ComplaintCategory112,
    districtLabel: string,
    description: string,
    day: number
  ): CivicComplaint112 {
    const complaint: CivicComplaint112 = {
      complaintId: `CMP-${String(this.cmpSeq++).padStart(4, '0')}`,
      category,
      department: COMPLAINT_DEPT_MAP[category],
      districtLabel: districtLabel.trim() || 'Ocean Drive',
      description: description.trim() || `Simulated ${category.replace(/_/g, ' ')} report`,
      stage: 'submitted',
      day,
    };
    this.complaints.unshift(complaint);
    if (this.complaints.length > 25) this.complaints.length = 25;
    return complaint;
  }

  public advanceComplaint(complaintId: string): { ok: boolean; stage?: ComplaintStage112; message: string } {
    const c = this.complaints.find((x) => x.complaintId === complaintId);
    if (!c) return { ok: false, message: 'Complaint not found.' };
    const idx = COMPLAINT_STAGE_ORDER.indexOf(c.stage);
    if (idx === -1 || idx >= COMPLAINT_STAGE_ORDER.length - 1) {
      return { ok: false, stage: c.stage, message: `${c.complaintId} is already resolved.` };
    }
    c.stage = COMPLAINT_STAGE_ORDER[idx + 1];
    if (c.stage === 'resolved') {
      this.civicTrustPct = Math.min(99, this.civicTrustPct + 1);
    }
    return { ok: true, stage: c.stage, message: `${c.complaintId} moved to ${c.stage} (${c.department}).` };
  }

  public approveProposal(proposalId: string): { ok: boolean; message: string } {
    const p = this.proposals.find((x) => x.proposalId === proposalId);
    if (!p) return { ok: false, message: 'Proposal not found.' };
    if (p.status === 'public_consultation') {
      p.status = 'approved';
      return { ok: true, message: `Proposal "${p.title}" approved by Planning Authority.` };
    }
    if (p.status === 'approved') {
      p.status = 'under_construction';
      return { ok: true, message: `Proposal "${p.title}" cleared for municipal construction.` };
    }
    return { ok: false, message: `"${p.title}" is already under construction.` };
  }

  public stepGovernmentDay(day: number): { settled: boolean; municipalRevenue: number; resolvedComplaints: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, municipalRevenue: 0, resolvedComplaints: 0 };
    this.lastSettledDay = cleanDay;

    let municipalRevenue = 0;
    for (const o of this.offices) {
      const daily = o.type === 'tax_revenue_dept' ? 3200 : 480;
      o.revenueCollected += daily;
      municipalRevenue += daily;
      o.activeRequests = Math.max(2, o.activeRequests - 1);
    }
    for (const r of this.requests) {
      if (r.status === 'received') r.status = 'in_review';
      else if (r.status === 'in_review') r.status = 'approved';
    }
    let resolvedComplaints = 0;
    for (const c of this.complaints) {
      if (c.stage !== 'resolved') {
        const res = this.advanceComplaint(c.complaintId);
        if (res.stage === 'resolved') resolvedComplaints += 1;
      }
    }
    return { settled: true, municipalRevenue, resolvedComplaints };
  }

  public getAuditSummary() {
    return {
      officeCount: this.offices.length,
      enterableCount: this.offices.filter((o) => o.enterable).length,
      totalStaff: this.offices.reduce((a, o) => a + o.staffCount, 0),
      openComplaints: this.complaints.filter((c) => c.stage !== 'resolved').length,
      openRequests: this.requests.filter((r) => r.status !== 'approved').length,
      proposalCount: this.proposals.length,
      civicTrustPct: this.civicTrustPct,
      totalRevenue: Math.round(this.offices.reduce((a, o) => a + o.revenueCollected, 0)),
    };
  }

  public exportSnapshot(): GovernmentSnapshotP112 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      reqSeq: this.reqSeq,
      cmpSeq: this.cmpSeq,
      civicTrustPct: this.civicTrustPct,
      offices: this.offices.map((o) => ({
        id: o.id,
        revenueCollected: o.revenueCollected,
        activeRequests: o.activeRequests,
      })),
      requests: this.requests.slice(0, 25).map((r) => ({ ...r })),
      complaints: this.complaints.slice(0, 25).map((c) => ({ ...c })),
      proposals: this.proposals.map((p) => ({ ...p })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<GovernmentSnapshotP112>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.reqSeq === 'number') this.reqSeq = Math.max(1, Math.floor(snap.reqSeq));
    if (typeof snap.cmpSeq === 'number') this.cmpSeq = Math.max(1, Math.floor(snap.cmpSeq));
    if (typeof snap.civicTrustPct === 'number') this.civicTrustPct = Math.max(0, Math.min(100, snap.civicTrustPct));
    if (Array.isArray(snap.offices)) {
      for (const item of snap.offices) {
        const target = this.offices.find((o) => o.id === item.id);
        if (target) {
          target.revenueCollected = Math.max(0, item.revenueCollected ?? target.revenueCollected);
          target.activeRequests = Math.max(0, item.activeRequests ?? target.activeRequests);
        }
      }
    }
    if (Array.isArray(snap.requests)) this.requests = snap.requests.slice(0, 25);
    if (Array.isArray(snap.complaints)) this.complaints = snap.complaints.slice(0, 25);
    if (Array.isArray(snap.proposals) && snap.proposals.length > 0) this.proposals = snap.proposals;
    return true;
  }
}
