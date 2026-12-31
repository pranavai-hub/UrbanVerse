import { PopulationSettlementId } from '../npcs/worldPopulation600k';

// ============================================================================
// PHASE 111 — ADVANCED EDUCATION, SCHOOLS, COLLEGES & UNIVERSITIES ECOSYSTEM
// Fictional simulation covering primary/secondary/high schools, colleges,
// universities, engineering & AI institutes, libraries, and vocational centres.
// Connects to existing economy, employment, transit, and Phase 114/115 demand.
// ============================================================================

export type EducationInstitutionType111 =
  | 'primary_school'
  | 'high_school'
  | 'college'
  | 'university'
  | 'engineering_institute'
  | 'ai_training_centre'
  | 'library_research'
  | 'vocational_centre';

export type AcademicActivityType111 =
  | 'classroom_lesson'
  | 'lab_demo'
  | 'library_research'
  | 'group_discussion'
  | 'competition'
  | 'cultural_program'
  | 'sports_event'
  | 'science_exhibition'
  | 'graduation';

export interface EducationInstitution111 {
  id: string;
  name: string;
  type: EducationInstitutionType111;
  settlementId: PopulationSettlementId;
  buildingId: string;
  enterable: boolean;
  facilities: string[];
  capacity: number;
  enrolledStudents: number;
  facultyCount: number;
  busRoutes: string[];
  tuitionPerTerm: number;
  scholarshipPool: number;
  revenueTotal: number;
  satisfactionPct: number;
  lodTier: 'nearby_detailed' | 'regional_aggregated' | 'distant_statistical';
}

export interface CampusNpcRole111 {
  id: string;
  name: string;
  role: 'student' | 'teacher' | 'professor' | 'principal' | 'researcher' | 'librarian' | 'admin' | 'campus_security';
  institutionId: string;
  scheduleSummary: string;
  activeFocus: string;
}

export interface AcademicEnrollment111 {
  enrollmentId: string;
  studentName: string;
  institutionId: string;
  institutionName: string;
  program: string;
  termFee: number;
  scholarshipApplied: number;
  progressPct: number;
  gradeLabel: string;
  status: 'enrolled' | 'exam_scheduled' | 'completed';
  day: number;
}

export interface AcademicEventLog111 {
  eventId: string;
  institutionId: string;
  institutionName: string;
  activity: AcademicActivityType111;
  title: string;
  participants: number;
  day: number;
}

export interface EducationSnapshotP111 {
  version: 1;
  lastSettledDay: number;
  enrollSeq: number;
  eventSeq: number;
  skillIndexPct: number;
  institutions: Array<{
    id: string;
    enrolledStudents: number;
    scholarshipPool: number;
    revenueTotal: number;
    satisfactionPct: number;
  }>;
  enrollments: AcademicEnrollment111[];
  events: AcademicEventLog111[];
}

const DEFAULT_ACTIVITY_TITLES: Record<AcademicActivityType111, string> = {
  classroom_lesson: 'Interactive Classroom Session',
  lab_demo: 'Safe Simulated Lab Demonstration',
  library_research: 'Guided Archive & Literature Review',
  group_discussion: 'Civic & Ethics Seminar Roundtable',
  competition: 'UrbanVerse Academic Olympiad',
  cultural_program: 'Campus Heritage & Arts Showcase',
  sports_event: 'Inter-Campus Athletics Meet',
  science_exhibition: 'Annual Innovation & Robotics Expo',
  graduation: 'Commencement & Certificate Ceremony',
};

export class EducationCampusPhase111 {
  private institutions: EducationInstitution111[] = [];
  private campusNpcs: CampusNpcRole111[] = [];
  private enrollments: AcademicEnrollment111[] = [];
  private events: AcademicEventLog111[] = [];
  private skillIndexPct = 78;
  private lastSettledDay = 0;
  private enrollSeq = 1;
  private eventSeq = 1;

  constructor() {
    this.seedInstitutions();
    this.seedCampusNpcs();
  }

  private seedInstitutions(): void {
    this.institutions = [
      {
        id: 'edu_vb_primary',
        name: 'Ocean Breeze Primary & Middle School',
        type: 'primary_school',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_primary',
        enterable: true,
        facilities: ['Classrooms', 'Science Corner', 'Playground', 'Library', 'Canteen', 'Bus Bay'],
        capacity: 480,
        enrolledStudents: 412,
        facultyCount: 28,
        busRoutes: ['SB-01 Coastal Loop', 'SB-02 Harbor Estates'],
        tuitionPerTerm: 0,
        scholarshipPool: 8000,
        revenueTotal: 14500,
        satisfactionPct: 91,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'edu_vb_highschool',
        name: 'Vice Bay Maritime High School',
        type: 'high_school',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_highschool',
        enterable: true,
        facilities: ['Classrooms', 'Computer Lab', 'Exam Hall', 'Staff Room', 'Principal Office', 'Track Field'],
        capacity: 820,
        enrolledStudents: 715,
        facultyCount: 52,
        busRoutes: ['SB-03 Downtown Express', 'SB-04 Oceanview'],
        tuitionPerTerm: 40,
        scholarshipPool: 16000,
        revenueTotal: 34200,
        satisfactionPct: 87,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'edu_vb_university',
        name: 'Vice Bay State University',
        type: 'university',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_university',
        enterable: true,
        facilities: ['Lecture Halls', 'Research Centre', 'Student Hostels', 'Auditorium', 'Cafeteria', 'Sports Arena'],
        capacity: 4200,
        enrolledStudents: 3680,
        facultyCount: 245,
        busRoutes: ['CB-101 Central Campus', 'CB-102 Metro Link'],
        tuitionPerTerm: 180,
        scholarshipPool: 65000,
        revenueTotal: 284000,
        satisfactionPct: 89,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'edu_mv_engineering',
        name: 'Metrovale Institute of Engineering & Robotics',
        type: 'engineering_institute',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_engineering',
        enterable: true,
        facilities: ['CAD Studios', 'Simulation Labs', 'Prototype Workshop', 'Lecture Theatres', 'Bike Plaza'],
        capacity: 1900,
        enrolledStudents: 1620,
        facultyCount: 118,
        busRoutes: ['CB-201 Tech Corridor'],
        tuitionPerTerm: 220,
        scholarshipPool: 42000,
        revenueTotal: 196000,
        satisfactionPct: 92,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'edu_mv_ai_center',
        name: 'Metrovale Compute & AI Training Centre',
        type: 'ai_training_centre',
        settlementId: 'metrovale_city',
        buildingId: 'bldg_mv_ai_center',
        enterable: true,
        facilities: ['Training Clusters', 'Seminar Rooms', 'Career Guidance Desk', 'Co-Study Lounge'],
        capacity: 640,
        enrolledStudents: 518,
        facultyCount: 36,
        busRoutes: ['CB-201 Tech Corridor'],
        tuitionPerTerm: 140,
        scholarshipPool: 22000,
        revenueTotal: 78500,
        satisfactionPct: 90,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'edu_rv_college',
        name: 'Riverview Arts & Commerce College',
        type: 'college',
        settlementId: 'riverview_town',
        buildingId: 'bldg_rv_college',
        enterable: true,
        facilities: ['Commerce Wing', 'Arts Studios', 'Auditorium', 'Cafeteria', 'Hostel Block'],
        capacity: 1100,
        enrolledStudents: 890,
        facultyCount: 64,
        busRoutes: ['CB-301 Riverview Line'],
        tuitionPerTerm: 120,
        scholarshipPool: 24000,
        revenueTotal: 68400,
        satisfactionPct: 86,
        lodTier: 'regional_aggregated',
      },
      {
        id: 'edu_vb_library',
        name: 'Grand Vice Bay Central Library & Research Archive',
        type: 'library_research',
        settlementId: 'vice_bay_city',
        buildingId: 'bldg_vb_library',
        enterable: true,
        facilities: ['Reading Halls', 'Digital Archives', 'Quiet Study Pods', 'Microfilm Room'],
        capacity: 520,
        enrolledStudents: 340,
        facultyCount: 22,
        busRoutes: ['City Bus Route 1'],
        tuitionPerTerm: 0,
        scholarshipPool: 6000,
        revenueTotal: 9200,
        satisfactionPct: 94,
        lodTier: 'nearby_detailed',
      },
      {
        id: 'edu_ir_vocational',
        name: 'Ironridge Industrial & Vocational Training Centre',
        type: 'vocational_centre',
        settlementId: 'ironridge_industrial',
        buildingId: 'bldg_ir_vocational',
        enterable: true,
        facilities: ['Trade Simulators', 'Safety Briefing Hall', 'Equipment Yard', 'Placement Office'],
        capacity: 750,
        enrolledStudents: 604,
        facultyCount: 44,
        busRoutes: ['CB-401 Industrial Loop'],
        tuitionPerTerm: 75,
        scholarshipPool: 18000,
        revenueTotal: 52100,
        satisfactionPct: 88,
        lodTier: 'distant_statistical',
      },
    ];
  }

  private seedCampusNpcs(): void {
    this.campusNpcs = [
      { id: 'cnpc_1', name: 'Dr. Kavya Menon', role: 'professor', institutionId: 'edu_vb_university', scheduleSummary: '09:00–17:00 Lecture & Lab Hours', activeFocus: 'Urban Economics & Planning' },
      { id: 'cnpc_2', name: 'Principal Daniel Brooks', role: 'principal', institutionId: 'edu_vb_highschool', scheduleSummary: '08:00–16:00 Administration', activeFocus: 'Student Wellbeing & Standards' },
      { id: 'cnpc_3', name: 'Liam Ortiz', role: 'student', institutionId: 'edu_vb_university', scheduleSummary: '08:30–15:30 Classes & Library', activeFocus: 'Civil Engineering Capstone' },
      { id: 'cnpc_4', name: 'Nadia Chen', role: 'researcher', institutionId: 'edu_mv_ai_center', scheduleSummary: '10:00–18:00 Research Shift', activeFocus: 'Traffic Simulation Models' },
      { id: 'cnpc_5', name: 'Arthur Hale', role: 'librarian', institutionId: 'edu_vb_library', scheduleSummary: '09:00–18:00 Archive Desk', activeFocus: 'Historical Island Maps' },
      { id: 'cnpc_6', name: 'Sofia Patel', role: 'teacher', institutionId: 'edu_vb_primary', scheduleSummary: '08:00–14:30 Homeroom', activeFocus: 'Foundational Science' },
      { id: 'cnpc_7', name: 'Officer Omar Reyes', role: 'campus_security', institutionId: 'edu_vb_university', scheduleSummary: '07:00–19:00 Gate & Quad', activeFocus: 'Safe Crossing & Visitor Desk' },
      { id: 'cnpc_8', name: 'Hannah Kim', role: 'admin', institutionId: 'edu_ir_vocational', scheduleSummary: '09:00–17:00 Admissions', activeFocus: 'Career Placement Matching' },
    ];
  }

  public getInstitutions(): EducationInstitution111[] {
    return this.institutions.map((i) => ({ ...i, facilities: [...i.facilities], busRoutes: [...i.busRoutes] }));
  }

  public getCampusNpcs(): CampusNpcRole111[] {
    return this.campusNpcs.map((n) => ({ ...n }));
  }

  public getEnrollments(): AcademicEnrollment111[] {
    return this.enrollments.map((e) => ({ ...e }));
  }

  public getEvents(): AcademicEventLog111[] {
    return this.events.map((e) => ({ ...e }));
  }

  public enrollInProgram(
    institutionId: string,
    studentName: string,
    program: string,
    availableFunds: number,
    day: number,
    applyScholarship = false
  ): { ok: boolean; enrollment: AcademicEnrollment111 | null; chargedFee: number; message: string } {
    const inst = this.institutions.find((i) => i.id === institutionId);
    if (!inst) return { ok: false, enrollment: null, chargedFee: 0, message: 'Institution not found.' };
    if (inst.enrolledStudents >= inst.capacity) {
      return { ok: false, enrollment: null, chargedFee: 0, message: `${inst.name} is currently at capacity.` };
    }
    const cleanName = studentName.trim() || 'Phoenix Carter';
    const cleanProgram = program.trim() || 'General Studies';
    const dup = this.enrollments.find(
      (e) =>
        e.institutionId === institutionId &&
        e.studentName.toLowerCase() === cleanName.toLowerCase() &&
        e.program.toLowerCase() === cleanProgram.toLowerCase() &&
        e.status !== 'completed'
    );
    if (dup) {
      return { ok: false, enrollment: null, chargedFee: 0, message: `Already enrolled (${dup.enrollmentId}).` };
    }
    const maxScholarship = applyScholarship && inst.tuitionPerTerm > 0 ? Math.min(Math.round(inst.tuitionPerTerm * 0.4), inst.scholarshipPool) : 0;
    const chargedFee = Math.max(0, inst.tuitionPerTerm - maxScholarship);
    if (availableFunds < chargedFee) {
      return { ok: false, enrollment: null, chargedFee: 0, message: `Insufficient funds ($${chargedFee} needed).` };
    }
    inst.enrolledStudents += 1;
    inst.scholarshipPool -= maxScholarship;
    inst.revenueTotal += chargedFee;

    const enrollment: AcademicEnrollment111 = {
      enrollmentId: `EDU-${String(this.enrollSeq++).padStart(4, '0')}`,
      studentName: cleanName,
      institutionId: inst.id,
      institutionName: inst.name,
      program: cleanProgram,
      termFee: chargedFee,
      scholarshipApplied: maxScholarship,
      progressPct: 10,
      gradeLabel: 'In Progress',
      status: 'enrolled',
      day,
    };
    this.enrollments.unshift(enrollment);
    return {
      ok: true,
      enrollment,
      chargedFee,
      message: `Enrolled ${cleanName} in ${cleanProgram} at ${inst.name} (${enrollment.enrollmentId})${maxScholarship > 0 ? ` — $${maxScholarship} scholarship applied` : ''}.`,
    };
  }

  public advanceEnrollment(enrollmentId: string): { ok: boolean; status?: AcademicEnrollment111['status']; message: string } {
    const e = this.enrollments.find((x) => x.enrollmentId === enrollmentId);
    if (!e || e.status === 'completed') return { ok: false, message: 'Enrollment already completed or not found.' };
    if (e.status === 'enrolled') {
      e.progressPct = 65;
      e.status = 'exam_scheduled';
      e.gradeLabel = 'Exam Scheduled';
      return { ok: true, status: e.status, message: `${e.program} exam scheduled for ${e.studentName} (${e.enrollmentId}).` };
    }
    e.progressPct = 100;
    e.status = 'completed';
    e.gradeLabel = e.scholarshipApplied > 0 ? 'A (Honours)' : 'A- (Pass)';
    this.skillIndexPct = Math.min(99, this.skillIndexPct + 1);
    return { ok: true, status: e.status, message: `${e.studentName} graduated from ${e.program} — Grade ${e.gradeLabel}!` };
  }

  public hostActivity(
    institutionId: string,
    activity: AcademicActivityType111,
    day: number,
    customTitle?: string
  ): { ok: boolean; event: AcademicEventLog111 | null; message: string } {
    const inst = this.institutions.find((i) => i.id === institutionId);
    if (!inst) return { ok: false, event: null, message: 'Institution not found.' };
    const participants = Math.max(12, Math.min(inst.enrolledStudents, Math.round(inst.enrolledStudents * 0.14)));
    inst.satisfactionPct = Math.min(99, inst.satisfactionPct + 1);
    const event: AcademicEventLog111 = {
      eventId: `EVT-${String(this.eventSeq++).padStart(4, '0')}`,
      institutionId: inst.id,
      institutionName: inst.name,
      activity,
      title: customTitle?.trim() || DEFAULT_ACTIVITY_TITLES[activity],
      participants,
      day,
    };
    this.events.unshift(event);
    if (this.events.length > 25) this.events.length = 25;
    return {
      ok: true,
      event,
      message: `Hosted "${event.title}" at ${inst.name} (${participants} attendees).`,
    };
  }

  public stepEducationDay(day: number): { settled: boolean; tuitionRevenue: number; graduates: number } {
    const cleanDay = Math.max(0, Math.floor(day));
    if (cleanDay <= this.lastSettledDay) return { settled: false, tuitionRevenue: 0, graduates: 0 };
    this.lastSettledDay = cleanDay;

    let tuitionRevenue = 0;
    for (const inst of this.institutions) {
      const daily = Math.round(inst.enrolledStudents * Math.max(2, inst.tuitionPerTerm * 0.08));
      inst.revenueTotal += daily;
      tuitionRevenue += daily;
      inst.scholarshipPool = Math.min(90000, inst.scholarshipPool + 150);
    }

    let graduates = 0;
    for (const e of this.enrollments) {
      if (e.status === 'enrolled') {
        e.progressPct = Math.min(60, e.progressPct + 20);
      } else if (e.status === 'exam_scheduled') {
        e.progressPct = 100;
        e.status = 'completed';
        e.gradeLabel = e.scholarshipApplied > 0 ? 'A (Honours)' : 'A- (Pass)';
        graduates += 1;
      }
    }
    this.skillIndexPct = Math.min(99, Math.max(60, this.skillIndexPct + (cleanDay % 3 === 0 ? 1 : 0)));
    return { settled: true, tuitionRevenue, graduates };
  }

  public getAuditSummary() {
    return {
      institutionCount: this.institutions.length,
      enterableCount: this.institutions.filter((i) => i.enterable).length,
      totalStudents: this.institutions.reduce((a, i) => a + i.enrolledStudents, 0),
      totalFaculty: this.institutions.reduce((a, i) => a + i.facultyCount, 0),
      activeEnrollments: this.enrollments.filter((e) => e.status !== 'completed').length,
      eventsHosted: this.events.length,
      skillIndexPct: this.skillIndexPct,
      totalRevenue: Math.round(this.institutions.reduce((a, i) => a + i.revenueTotal, 0)),
    };
  }

  public exportSnapshot(): EducationSnapshotP111 {
    return {
      version: 1,
      lastSettledDay: this.lastSettledDay,
      enrollSeq: this.enrollSeq,
      eventSeq: this.eventSeq,
      skillIndexPct: this.skillIndexPct,
      institutions: this.institutions.map((i) => ({
        id: i.id,
        enrolledStudents: i.enrolledStudents,
        scholarshipPool: i.scholarshipPool,
        revenueTotal: i.revenueTotal,
        satisfactionPct: i.satisfactionPct,
      })),
      enrollments: this.enrollments.slice(0, 25).map((e) => ({ ...e })),
      events: this.events.slice(0, 20).map((e) => ({ ...e })),
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<EducationSnapshotP111>;
    if (snap.version !== 1) return false;
    if (typeof snap.lastSettledDay === 'number') this.lastSettledDay = Math.max(0, Math.floor(snap.lastSettledDay));
    if (typeof snap.enrollSeq === 'number') this.enrollSeq = Math.max(1, Math.floor(snap.enrollSeq));
    if (typeof snap.eventSeq === 'number') this.eventSeq = Math.max(1, Math.floor(snap.eventSeq));
    if (typeof snap.skillIndexPct === 'number') this.skillIndexPct = Math.max(0, Math.min(100, snap.skillIndexPct));
    if (Array.isArray(snap.institutions)) {
      for (const item of snap.institutions) {
        const target = this.institutions.find((i) => i.id === item.id);
        if (target) {
          target.enrolledStudents = Math.max(0, Math.min(target.capacity, Math.floor(item.enrolledStudents ?? target.enrolledStudents)));
          target.scholarshipPool = Math.max(0, item.scholarshipPool ?? target.scholarshipPool);
          target.revenueTotal = Math.max(0, item.revenueTotal ?? target.revenueTotal);
          target.satisfactionPct = Math.max(0, Math.min(100, item.satisfactionPct ?? target.satisfactionPct));
        }
      }
    }
    if (Array.isArray(snap.enrollments)) this.enrollments = snap.enrollments.slice(0, 25);
    if (Array.isArray(snap.events)) this.events = snap.events.slice(0, 20);
    return true;
  }
}
