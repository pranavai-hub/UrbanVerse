import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 110 — ADVANCED HEALTHCARE, HOSPITALS, MEDICAL SERVICES & PUBLIC HEALTH
// Strictly fictional, non-graphic simulation connecting hospitals, clinics,
// pharmacies, non-prescription supplies, ambulances, and public health metrics.
// Connects to Phase 107 logistics deliveries & existing emergency dispatch.
// Strictly stops at Phase 110 — NO Phase 111 code.
// ============================================================================

export type HealthcareFacilityType110 =
  | 'large_hospital'
  | 'community_hospital'
  | 'clinic'
  | 'diagnostic_center'
  | 'pharmacy'
  | 'public_health_center';

export type MedicalDepartment110 =
  | 'general_medicine'
  | 'cardiology'
  | 'orthopaedics'
  | 'paediatrics'
  | 'emergency'
  | 'pharmacy';

export const APPOINTMENT_TIME_SLOTS = [
  '09:00 AM',
  '10:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
] as const;

export const VISIT_REASONS = [
  'Routine Check-Up',
  'Wellness Screening',
  'Follow-Up Review',
  'Sports Physical',
  'Prescription Renewal',
] as const;

export interface PatientProfile110 {
  patientId: string;
  fullName: string;
  ageGroup: 'Adult (18–64)' | 'Senior (65+)' | 'Youth (Under 18)';
  bloodGroup: 'O+' | 'A+' | 'B+' | 'AB+' | 'O-' | 'A-' | 'B-' | 'AB-' | 'Unknown';
  insuranceType: 'public' | 'private' | 'self_pay';
  emergencyContact: string;
  contactNote: string;
  registeredFacilityId: string;
  registeredDay: number;
}

export interface HealthcareFacility110 {
  id: string;
  name: string;
  type: HealthcareFacilityType110;
  ownership: 'public' | 'private';
  settlementId: PopulationSettlementId;
  buildingId: string;
  enterable: boolean;
  departments: MedicalDepartment110[];
  totalBeds: number;
  availableBeds: number;
  medicalSupplyStock: number;
  maxSupplyStock: number;
  waitingQueueCount: number;
  operatingCostPerDay: number;
  revenueTotal: number;
  staff: {
    doctors: number;
    nurses: number;
    paramedics: number;
    receptionists: number;
    pharmacists: number;
    administrators: number;
  };
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface PatientAppointment110 {
  appointmentId: string;
  facilityId: string;
  facilityName: string;
  patientName: string;
  department: MedicalDepartment110;
  serviceFee: number;
  status: 'scheduled' | 'in_consultation' | 'admitted' | 'discharged';
  roomNumber: string | null;
  day: number;
  timeSlot?: string;
  visitReason?: string;
  doctorName?: string;
  consultationNotes?: string;
}

export interface AmbulanceDispatch110 {
  dispatchId: string;
  facilityId: string;
  districtLabel: string;
  status: 'dispatched' | 'en_route' | 'arrived_scene' | 'returned_hospital';
  day: number;
}

export interface HealthcareSnapshotP110 {
  version: 1;
  lastSettledDay: number;
  apptSeq: number;
  dispatchSeq: number;
  sanitationIndexPct: number;
  communityHealthPct: number;
  activeCampaigns: number;
  facilities: Array<{
    id: string;
    availableBeds: number;
    medicalSupplyStock: number;
    revenueTotal: number;
  }>;
  appointments: PatientAppointment110[];
  dispatches: AmbulanceDispatch110[];
  patients?: PatientProfile110[];
  patientSeq?: number;
}

export class HealthcarePublicPhase110 {
  private facilities: HealthcareFacility110[] = [];
  private appointments: PatientAppointment110[] = [];
  private dispatches: AmbulanceDispatch110[] = [];
  private patients: PatientProfile110[] = [];
  private sanitationIndexPct = 88;
  private communityHealthPct = 86;
  private activeCampaigns = 2;
  private lastSettledDay = 0;
  private apptSeq = 1;
  private dispatchSeq = 1;
  private patientSeq = 1;

  constructor() {
    this.seedFacilities();
    this.patients = [
      {
        patientId: `PAT-${String(this.patientSeq++).padStart(4, '0')}`,
        fullName: 'Phoenix Carter',
        ageGroup: 'Adult (18–64)',
        bloodGroup: 'O+',
        insuranceType: 'public',
        emergencyContact: 'Celeste Morgan',
        contactNote: 'Vice Bay City resident profile',
        registeredFacilityId: 'hlth_vb_central_hospital',
        registeredDay: 0,
      },
    ];
  }

  private seedFacilities(): void {
    this.facilities = [
      {
        id: 'hlth_vb_central_hospital',
        name: 'Vice Bay Central General Hospital',
        type: 'large_hospital',
        ownership: 'public',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_hospital',
        enterable: true,
        departments: ['general_medicine', 'cardiology', 'orthopaedics', 'paediatrics', 'emergency', 'pharmacy'],
        totalBeds: 120,
        availableBeds: 42,
        medicalSupplyStock: 190,
        maxSupplyStock: 300,
        waitingQueueCount: 14,
        operatingCostPerDay: 2600,
        revenueTotal: 78500,
        staff: { doctors: 24, nurses: 48, paramedics: 12, receptionists: 8, pharmacists: 6, administrators: 6 },
        lodTier: 'nearby_detailed',
      },
      {
        id: 'hlth_mv_community',
        name: 'Metrovale Community Hospital',
        type: 'community_hospital',
        ownership: 'private',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_hospital',
        enterable: true,
        departments: ['general_medicine', 'orthopaedics', 'emergency', 'pharmacy'],
        totalBeds: 64,
        availableBeds: 21,
        medicalSupplyStock: 130,
        maxSupplyStock: 200,
        waitingQueueCount: 9,
        operatingCostPerDay: 1450,
        revenueTotal: 44200,
        staff: { doctors: 14, nurses: 26, paramedics: 6, receptionists: 4, pharmacists: 3, administrators: 3 },
        lodTier: 'regional_aggregated',
      },
      {
        id: 'hlth_zl_clinic',
        name: 'Zenith Lakeside Family Clinic',
        type: 'clinic',
        ownership: 'private',
        settlementId: 'zenith_lake',
        buildingId: 'bldg_zl_lakeside_clinic',
        enterable: true,
        departments: ['general_medicine', 'paediatrics'],
        totalBeds: 12,
        availableBeds: 7,
        medicalSupplyStock: 68,
        maxSupplyStock: 110,
        waitingQueueCount: 4,
        operatingCostPerDay: 420,
        revenueTotal: 12900,
        staff: { doctors: 4, nurses: 6, paramedics: 1, receptionists: 2, pharmacists: 1, administrators: 1 },
        lodTier: 'regional_aggregated',
      },
      {
        id: 'hlth_fp_clinic',
        name: 'Frostpeak Alpine Triage Clinic',
        type: 'clinic',
        ownership: 'public',
        settlementId: 'frostpeak_mountains',
        buildingId: 'bldg_fp_mountain_clinic',
        enterable: true,
        departments: ['general_medicine', 'emergency'],
        totalBeds: 10,
        availableBeds: 6,
        medicalSupplyStock: 55,
        maxSupplyStock: 90,
        waitingQueueCount: 2,
        operatingCostPerDay: 380,
        revenueTotal: 8400,
        staff: { doctors: 3, nurses: 5, paramedics: 3, receptionists: 1, pharmacists: 0, administrators: 1 },
        lodTier: 'distant_statistical',
      },
      {
        id: 'hlth_vb_pharmacy',
        name: 'Coral Galleria Wellness Pharmacy',
        type: 'pharmacy',
        ownership: 'private',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_coral_mall',
        enterable: true,
        departments: ['pharmacy'],
        totalBeds: 0,
        availableBeds: 0,
        medicalSupplyStock: 115,
        maxSupplyStock: 180,
        waitingQueueCount: 5,
        operatingCostPerDay: 260,
        revenueTotal: 16200,
        staff: { doctors: 0, nurses: 0, paramedics: 0, receptionists: 2, pharmacists: 4, administrators: 1 },
        lodTier: 'nearby_detailed',
      },
      {
        id: 'hlth_vb_public_center',
        name: 'Vice Bay Public Health & Screening Centre',
        type: 'public_health_center',
        ownership: 'public',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_health_center',
        enterable: false,
        departments: ['general_medicine', 'paediatrics'],
        totalBeds: 0,
        availableBeds: 0,
        medicalSupplyStock: 95,
        maxSupplyStock: 150,
        waitingQueueCount: 7,
        operatingCostPerDay: 540,
        revenueTotal: 6100,
        staff: { doctors: 4, nurses: 10, paramedics: 2, receptionists: 3, pharmacists: 1, administrators: 2 },
        lodTier: 'distant_statistical',
      },
    ];
  }

  public getFacilities(): HealthcareFacility110[] {
    return this.facilities.map((f) => ({
      ...f,
      departments: [...f.departments],
      staff: { ...f.staff },
    }));
  }

  public getAppointments(): PatientAppointment110[] {
    return this.appointments.map((a) => ({ ...a }));
  }

  public getDispatches(): AmbulanceDispatch110[] {
    return this.dispatches.map((d) => ({ ...d }));
  }

  public getRegisteredPatients(): PatientProfile110[] {
    return this.patients.map((p) => ({ ...p }));
  }

  public getFacilityDoctors(facilityId: string, department?: MedicalDepartment110): string[] {
    const roster: Record<MedicalDepartment110, string[]> = {
      general_medicine: ['Dr. Maya Lin', 'Dr. Arjun Patel'],
      cardiology: ['Dr. Samuel Hayes', 'Dr. Elena Brooks'],
      orthopaedics: ['Dr. Marcus Reid', 'Dr. Priya Nair'],
      paediatrics: ['Dr. Chloe Bennett', 'Dr. Omar Farooq'],
      emergency: ['Dr. Hannah Vance', 'Dr. Devon Ortiz'],
      pharmacy: ['Pharm. Rhea Kapoor', 'Pharm. Jonas Bell'],
    };
    const fac = this.facilities.find((f) => f.id === facilityId);
    if (!fac) return roster.general_medicine;
    if (department && fac.departments.includes(department)) {
      return roster[department];
    }
    const primaryDept = fac.departments[0] ?? 'general_medicine';
    return roster[primaryDept];
  }

  public registerPatient(input: {
    fullName: string;
    ageGroup: PatientProfile110['ageGroup'];
    bloodGroup: PatientProfile110['bloodGroup'];
    insuranceType: PatientProfile110['insuranceType'];
    emergencyContact: string;
    contactNote?: string;
    registeredFacilityId: string;
    day: number;
  }): { ok: boolean; patient: PatientProfile110 | null; message: string } {
    const cleanName = input.fullName.trim();
    if (cleanName.length < 2) {
      return { ok: false, patient: null, message: 'Please enter a valid patient name (min 2 characters).' };
    }
    const cleanEmergency = input.emergencyContact.trim();
    if (cleanEmergency.length < 2) {
      return { ok: false, patient: null, message: 'Please provide a fictional emergency contact name.' };
    }
    const fac = this.facilities.find((f) => f.id === input.registeredFacilityId);
    if (!fac) {
      return { ok: false, patient: null, message: 'Selected healthcare facility was not found.' };
    }
    const existing = this.patients.find((p) => p.fullName.toLowerCase() === cleanName.toLowerCase());
    if (existing) {
      existing.ageGroup = input.ageGroup;
      existing.bloodGroup = input.bloodGroup;
      existing.insuranceType = input.insuranceType;
      existing.emergencyContact = cleanEmergency;
      existing.contactNote = (input.contactNote ?? '').trim();
      existing.registeredFacilityId = fac.id;
      return {
        ok: true,
        patient: { ...existing },
        message: `Updated patient record ${existing.patientId} for ${existing.fullName}.`,
      };
    }
    const patient: PatientProfile110 = {
      patientId: `PAT-${String(this.patientSeq++).padStart(4, '0')}`,
      fullName: cleanName,
      ageGroup: input.ageGroup,
      bloodGroup: input.bloodGroup,
      insuranceType: input.insuranceType,
      emergencyContact: cleanEmergency,
      contactNote: (input.contactNote ?? '').trim(),
      registeredFacilityId: fac.id,
      registeredDay: input.day,
    };
    this.patients.unshift(patient);
    return {
      ok: true,
      patient: { ...patient },
      message: `Registered ${patient.fullName} (${patient.patientId}) at ${fac.name}.`,
    };
  }

  public deliverMedicalSupplies(facilityId: string, units: number): number {
    const f = this.facilities.find((x) => x.id === facilityId) ?? this.facilities[0];
    if (!f) return 0;
    const room = Math.max(0, f.maxSupplyStock - f.medicalSupplyStock);
    const added = Math.min(room, Math.max(0, Math.floor(units)));
    f.medicalSupplyStock += added;
    return added;
  }

  public scheduleAppointment(
    facilityId: string,
    department: MedicalDepartment110,
    patientName: string,
    availableFunds: number,
    day: number,
    options?: { timeSlot?: string; visitReason?: string; doctorName?: string }
  ): { ok: boolean; appointment: PatientAppointment110 | null; fee: number; message: string } {
    const fac = this.facilities.find((f) => f.id === facilityId);
    if (!fac) return { ok: false, appointment: null, fee: 0, message: 'Healthcare facility not found.' };
    if (!fac.departments.includes(department)) {
      return { ok: false, appointment: null, fee: 0, message: `${fac.name} does not offer ${department.replace('_', ' ')}.` };
    }
    const cleanPatient = patientName.trim() || 'Phoenix Carter';
    const existing = this.appointments.find(
      (a) =>
        a.facilityId === facilityId &&
        a.patientName.toLowerCase() === cleanPatient.toLowerCase() &&
        a.status !== 'discharged'
    );
    if (existing) {
      return { ok: false, appointment: null, fee: 0, message: `Active appointment already scheduled (${existing.appointmentId}).` };
    }
    const fee = fac.ownership === 'public' ? 45 : 110;
    if (availableFunds < fee) {
      return { ok: false, appointment: null, fee: 0, message: `Insufficient funds ($${fee} needed).` };
    }
    fac.revenueTotal += fee;
    fac.medicalSupplyStock = Math.max(0, fac.medicalSupplyStock - 2);
    const defaultDoctor = this.getFacilityDoctors(facilityId, department)[0];
    const appointment: PatientAppointment110 = {
      appointmentId: `APT-${String(this.apptSeq++).padStart(4, '0')}`,
      facilityId: fac.id,
      facilityName: fac.name,
      patientName: cleanPatient,
      department,
      serviceFee: fee,
      status: 'scheduled',
      roomNumber: null,
      day,
      timeSlot: options?.timeSlot ?? APPOINTMENT_TIME_SLOTS[0],
      visitReason: options?.visitReason ?? VISIT_REASONS[0],
      doctorName: options?.doctorName ?? defaultDoctor,
    };
    this.appointments.unshift(appointment);
    return {
      ok: true,
      appointment,
      fee,
      message: `Scheduled ${department.replace('_', ' ')} visit at ${fac.name} (${appointment.appointmentId}) — ${appointment.timeSlot}, $${fee}.`,
    };
  }

  public startConsultation(appointmentId: string): { ok: boolean; message: string } {
    const appt = this.appointments.find((a) => a.appointmentId === appointmentId);
    if (!appt || appt.status !== 'scheduled') {
      return { ok: false, message: 'Only scheduled appointments can begin consultation.' };
    }
    appt.status = 'in_consultation';
    appt.consultationNotes = `Fictional check-in completed with ${appt.doctorName ?? 'on-duty clinician'}.`;
    return { ok: true, message: `${appt.patientName} is now in consultation (${appt.appointmentId}).` };
  }

  public cancelAppointment(appointmentId: string): { ok: boolean; refundFee: number; message: string } {
    const idx = this.appointments.findIndex((a) => a.appointmentId === appointmentId);
    if (idx === -1) return { ok: false, refundFee: 0, message: 'Appointment not found.' };
    const appt = this.appointments[idx];
    if (appt.status !== 'scheduled') {
      return { ok: false, refundFee: 0, message: 'Only scheduled appointments can be cancelled.' };
    }
    const fac = this.facilities.find((f) => f.id === appt.facilityId);
    if (fac) {
      fac.revenueTotal = Math.max(0, fac.revenueTotal - appt.serviceFee);
      fac.medicalSupplyStock = Math.min(fac.maxSupplyStock, fac.medicalSupplyStock + 2);
    }
    this.appointments.splice(idx, 1);
    return {
      ok: true,
      refundFee: appt.serviceFee,
      message: `Cancelled ${appt.appointmentId} — refunded $${appt.serviceFee}.`,
    };
  }

  public admitAppointment(appointmentId: string): { ok: boolean; message: string } {
    const appt = this.appointments.find((a) => a.appointmentId === appointmentId);
    if (!appt || appt.status === 'discharged') return { ok: false, message: 'Appointment cannot be admitted.' };
    const fac = this.facilities.find((f) => f.id === appt.facilityId);
    if (!fac || fac.availableBeds <= 0) return { ok: false, message: 'No beds currently available.' };
    fac.availableBeds -= 1;
    appt.status = 'admitted';
    appt.roomNumber = `W-${100 + (fac.totalBeds - fac.availableBeds)}`;
    return { ok: true, message: `Admitted (${appt.appointmentId}) to room ${appt.roomNumber}.` };
  }

  public dischargeAppointment(appointmentId: string): { ok: boolean; message: string } {
    const appt = this.appointments.find((a) => a.appointmentId === appointmentId);
    if (!appt || appt.status === 'discharged') return { ok: false, message: 'Already discharged.' };
    if (appt.status === 'admitted') {
      const fac = this.facilities.find((f) => f.id === appt.facilityId);
      if (fac) fac.availableBeds = Math.min(fac.totalBeds, fac.availableBeds + 1);
    }
    appt.status = 'discharged';
    appt.roomNumber = null;
    return { ok: true, message: `Discharged ${appt.patientName} (${appt.appointmentId}).` };
  }

  public dispatchAmbulance(facilityId: string, districtLabel: string, day: number): AmbulanceDispatch110 {
    const dispatch: AmbulanceDispatch110 = {
      dispatchId: `EMS-${String(this.dispatchSeq++).padStart(4, '0')}`,
      facilityId,
      districtLabel,
      status: 'dispatched',
      day,
    };
    this.dispatches.unshift(dispatch);
    if (this.dispatches.length > 20) this.dispatches.length = 20;
    return dispatch;
  }

  public stepHealthcareDay(day: number): { settled: boolean; patientRevenue: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, patientRevenue: 0 };
    this.lastSettledDay = cleanDay;

    let patientRevenue = 0;
    for (const f of this.facilities) {
      const dailyVisits = f.type === 'large_hospital' ? 18 : f.type === 'community_hospital' ? 11 : 6;
      const supplyUse = Math.min(f.medicalSupplyStock, dailyVisits);
      f.medicalSupplyStock = Math.max(0, f.medicalSupplyStock - supplyUse);
      const rev = dailyVisits * (f.ownership === 'public' ? 35 : 80);
      f.revenueTotal += rev;
      patientRevenue += rev;
      f.waitingQueueCount = Math.max(1, Math.round(dailyVisits * 0.65));
    }

    for (const d of this.dispatches) {
      if (d.status !== 'returned_hospital') d.status = 'returned_hospital';
    }

    this.sanitationIndexPct = Math.max(70, Math.min(99, this.sanitationIndexPct + (cleanDay % 2 === 0 ? 1 : 0)));
    this.communityHealthPct = Math.max(72, Math.min(99, Math.round((this.sanitationIndexPct + 84) / 2)));
    return { settled: true, patientRevenue };
  }

  public getAuditSummary() {
    return {
      facilityCount: this.facilities.length,
      hospitalCount: this.facilities.filter((f) => f.type === 'large_hospital' || f.type === 'community_hospital').length,
      activeAppointments: this.appointments.filter((a) => a.status !== 'discharged').length,
      activeDispatches: this.dispatches.filter((d) => d.status !== 'returned_hospital').length,
      sanitationIndexPct: this.sanitationIndexPct,
      communityHealthPct: this.communityHealthPct,
      activeCampaigns: this.activeCampaigns,
      totalBeds: this.facilities.reduce((a, f) => a + f.totalBeds, 0),
      availableBeds: this.facilities.reduce((a, f) => a + f.availableBeds, 0),
      totalRevenue: Math.round(this.facilities.reduce((a, f) => a + f.revenueTotal, 0)),
    };
  }

  public exportSnapshot(): HealthcareSnapshotP110 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      apptSeq: this.apptSeq,
      dispatchSeq: this.dispatchSeq,
      sanitationIndexPct: this.sanitationIndexPct,
      communityHealthPct: this.communityHealthPct,
      activeCampaigns: this.activeCampaigns,
      facilities: this.facilities.map((f) => ({
        id: f.id,
        availableBeds: f.availableBeds,
        medicalSupplyStock: f.medicalSupplyStock,
        revenueTotal: f.revenueTotal,
      })),
      appointments: this.appointments.slice(0, 25).map((a) => ({ ...a })),
      dispatches: this.dispatches.slice(0, 15).map((d) => ({ ...d })),
      patients: this.patients.slice(0, 20).map((p) => ({ ...p })),
      patientSeq: this.patientSeq,
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<HealthcareSnapshotP110>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.apptSeq === 'number') this.apptSeq = Math.max(1, Math.floor(snap.apptSeq));
    if (typeof snap.dispatchSeq === 'number') this.dispatchSeq = Math.max(1, Math.floor(snap.dispatchSeq));
    if (typeof snap.patientSeq === 'number') this.patientSeq = Math.max(1, Math.floor(snap.patientSeq));
    if (typeof snap.sanitationIndexPct === 'number') this.sanitationIndexPct = Math.max(0, Math.min(100, snap.sanitationIndexPct));
    if (typeof snap.communityHealthPct === 'number') this.communityHealthPct = Math.max(0, Math.min(100, snap.communityHealthPct));
    if (Array.isArray(snap.facilities)) {
      for (const f of snap.facilities) {
        const target = this.facilities.find((x) => x.id === f.id);
        if (target) {
          target.availableBeds = Math.max(0, Math.min(target.totalBeds, Math.floor(f.availableBeds ?? target.availableBeds)));
          target.medicalSupplyStock = Math.max(0, Math.min(target.maxSupplyStock, Math.floor(f.medicalSupplyStock ?? target.medicalSupplyStock)));
          target.revenueTotal = Math.max(0, f.revenueTotal ?? target.revenueTotal);
        }
      }
    }
    if (Array.isArray(snap.appointments)) this.appointments = snap.appointments.slice(0, 25);
    if (Array.isArray(snap.dispatches)) this.dispatches = snap.dispatches.slice(0, 15);
    if (Array.isArray(snap.patients) && snap.patients.length > 0) this.patients = snap.patients.slice(0, 20);
    return true;
  }
}
