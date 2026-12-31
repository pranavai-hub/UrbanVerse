'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Ambulance,
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { createLedgerEntry } from '../../game/economy/EconomyManager';
import { getWorldEcosystemPhase106To110 } from '../../game/economy/worldEcosystemPhase106To110';
import {
  APPOINTMENT_TIME_SLOTS,
  MedicalDepartment110,
  PatientProfile110,
  VISIT_REASONS,
} from '../../game/economy/healthcarePublicPhase110';

type MedicalTab = 'facilities' | 'register' | 'schedule' | 'records';

interface MedicalHudPanelProps {
  open: boolean;
  onClose: () => void;
  onActiveCountChange?: (count: number) => void;
}

const DEPT_LABELS: Record<MedicalDepartment110, string> = {
  general_medicine: 'General Medicine',
  cardiology: 'Cardiology',
  orthopaedics: 'Orthopaedics',
  paediatrics: 'Paediatrics',
  emergency: 'Emergency',
  pharmacy: 'Pharmacy',
};

const AGE_GROUPS: PatientProfile110['ageGroup'][] = [
  'Adult (18–64)',
  'Senior (65+)',
  'Youth (Under 18)',
];

const BLOOD_GROUPS: PatientProfile110['bloodGroup'][] = [
  'O+',
  'A+',
  'B+',
  'AB+',
  'O-',
  'A-',
  'B-',
  'AB-',
  'Unknown',
];

const INSURANCE_OPTIONS: Array<{ id: PatientProfile110['insuranceType']; label: string }> = [
  { id: 'public', label: 'Public Plan' },
  { id: 'private', label: 'Private Plan' },
  { id: 'self_pay', label: 'Self-Pay' },
];

export const MedicalHudPanel: React.FC<MedicalHudPanelProps> = ({
  open,
  onClose,
  onActiveCountChange,
}) => {
  const bankBalance = useGameStore((s) => s.bankBalance);
  const credits = useGameStore((s) => s.credits);
  const currentDistrict = useGameStore((s) => s.currentDistrict);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  const [tab, setTab] = useState<MedicalTab>('facilities');
  const [tick, setTick] = useState(0);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const eco110 = useMemo(() => {
    const inst = getWorldEcosystemPhase106To110();
    inst.loadFromLocalStorageOnce();
    return inst;
  }, []);

  const facilities = eco110.healthcare.getFacilities();
  const patients = eco110.healthcare.getRegisteredPatients();
  const appointments = eco110.healthcare.getAppointments();
  const dispatches = eco110.healthcare.getDispatches();
  const audit = eco110.healthcare.getAuditSummary();

  // Registration form state
  const [regName, setRegName] = useState('Phoenix Carter');
  const [regAgeGroup, setRegAgeGroup] = useState<PatientProfile110['ageGroup']>('Adult (18–64)');
  const [regBloodGroup, setRegBloodGroup] = useState<PatientProfile110['bloodGroup']>('O+');
  const [regInsurance, setRegInsurance] = useState<PatientProfile110['insuranceType']>('public');
  const [regEmergencyContact, setRegEmergencyContact] = useState('Celeste Morgan');
  const [regFacilityId, setRegFacilityId] = useState('hlth_vb_central_hospital');
  const [regNote, setRegNote] = useState('');

  // Appointment scheduling form state
  const [schedPatientName, setSchedPatientName] = useState(patients[0]?.fullName ?? 'Phoenix Carter');
  const [schedFacilityId, setSchedFacilityId] = useState('hlth_vb_central_hospital');
  const [schedDept, setSchedDept] = useState<MedicalDepartment110>('general_medicine');
  const [schedSlot, setSchedSlot] = useState<string>(APPOINTMENT_TIME_SLOTS[0]);
  const [schedReason, setSchedReason] = useState<string>(VISIT_REASONS[0]);
  const [schedDoctor, setSchedDoctor] = useState<string>('');

  const selectedFacility = facilities.find((f) => f.id === schedFacilityId) ?? facilities[0];
  const validDept = selectedFacility.departments.includes(schedDept)
    ? schedDept
    : selectedFacility.departments[0];
  const availableDoctors = eco110.healthcare.getFacilityDoctors(selectedFacility.id, validDept);
  const selectedDoctor = availableDoctors.includes(schedDoctor)
    ? schedDoctor
    : availableDoctors[0];
  const estimatedFee = selectedFacility.ownership === 'public' ? 45 : 110;

  useEffect(() => {
    onActiveCountChange?.(audit.activeAppointments);
  }, [audit.activeAppointments, onActiveCountChange, tick]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const commit = (kind: 'ok' | 'err', text: string) => {
    eco110.saveToLocalStorage();
    setFeedback({ kind, text });
    setTick((t) => t + 1);
  };

  const applyBankLedgerDelta = (deltaBank: number, description: string) => {
    const s = useGameStore.getState();
    const nextBank = Math.max(0, Math.round(s.bankBalance + deltaBank));
    const entry = createLedgerEntry(
      'Civic Service',
      description,
      Math.round(deltaBank),
      s.credits + nextBank,
      timeOfDay
    );
    useGameStore.setState({
      bankBalance: nextBank,
      financialLedger: [entry, ...s.financialLedger].slice(0, 40),
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = eco110.healthcare.registerPatient({
      fullName: regName,
      ageGroup: regAgeGroup,
      bloodGroup: regBloodGroup,
      insuranceType: regInsurance,
      emergencyContact: regEmergencyContact,
      contactNote: regNote,
      registeredFacilityId: regFacilityId,
      day: eco110.getCurrentDay(),
    });
    if (res.ok && res.patient) {
      setSchedPatientName(res.patient.fullName);
      setSchedFacilityId(res.patient.registeredFacilityId);
      setRegNote('');
    }
    commit(res.ok ? 'ok' : 'err', res.message);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = eco110.healthcare.scheduleAppointment(
      selectedFacility.id,
      validDept,
      schedPatientName,
      bankBalance,
      eco110.getCurrentDay(),
      {
        timeSlot: schedSlot,
        visitReason: schedReason,
        doctorName: selectedDoctor,
      }
    );
    if (res.ok && res.appointment) {
      applyBankLedgerDelta(
        -res.fee,
        `Medical visit ${res.appointment.appointmentId} (${selectedFacility.name})`
      );
      setTab('records');
    }
    commit(res.ok ? 'ok' : 'err', res.message);
  };

  const quickOpenRegister = (facilityId: string) => {
    setRegFacilityId(facilityId);
    setTab('register');
    setFeedback(null);
  };

  const quickOpenSchedule = (facilityId: string) => {
    const fac = facilities.find((f) => f.id === facilityId);
    setSchedFacilityId(facilityId);
    if (fac && fac.departments[0]) {
      setSchedDept(fac.departments[0]);
    }
    setTab('schedule');
    setFeedback(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Vice Bay Medical Services"
      data-testid="medical-hud-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-3xl max-h-[90vh] sm:max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[#0b1220] border border-sky-400/35 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
              <HeartPulse className="w-4 h-4 text-rose-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base text-white truncate">
                Vice Bay Medical & Health Services
              </h2>
              <div className="text-[10px] sm:text-[11px] font-mono-tabular text-slate-400 truncate">
                Bank ${Math.round(bankBalance).toLocaleString()} · Cash ${Math.round(credits).toLocaleString()} · {audit.availableBeds}/{audit.totalBeds} beds open
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="medical-hud-close-btn"
            aria-label="Close Medical Panel"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 gap-1.5 px-3 sm:px-4 py-2 border-b border-slate-800/90 bg-slate-950/50 shrink-0">
          {(
            [
              { id: 'facilities', label: 'Facilities', icon: Building2 },
              { id: 'register', label: 'Register', icon: UserPlus },
              { id: 'schedule', label: 'Book Visit', icon: CalendarClock },
              {
                id: 'records',
                label: audit.activeAppointments > 0 ? `Records (${audit.activeAppointments})` : 'Records',
                icon: ClipboardList,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`medical-tab-${item.id}`}
                onClick={() => {
                  setTab(item.id);
                  setFeedback(null);
                }}
                className={`inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-display font-bold whitespace-nowrap cursor-pointer transition-colors border ${
                  active
                    ? 'bg-sky-500 border-sky-300 text-slate-950'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            data-testid="medical-feedback-banner"
            className={`mx-3 sm:mx-4 mt-3 px-3 py-2 rounded-lg border text-xs font-semibold shrink-0 flex items-center justify-between gap-2 ${
              feedback.kind === 'ok'
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-current/75 hover:text-current cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* TAB 1: FACILITIES */}
          {tab === 'facilities' && (
            <div className="space-y-3" data-testid="medical-panel-facilities">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Facilities</div>
                  <div className="font-display font-bold text-white">{audit.facilityCount} Active</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Open Beds</div>
                  <div className="font-display font-bold text-emerald-300">{audit.availableBeds} / {audit.totalBeds}</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Community Health</div>
                  <div className="font-display font-bold text-sky-300">{audit.communityHealthPct}%</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Sanitation</div>
                  <div className="font-display font-bold text-amber-300">{audit.sanitationIndexPct}%</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {facilities.map((fac) => {
                  const bedPct = fac.totalBeds > 0 ? Math.round((fac.availableBeds / fac.totalBeds) * 100) : 0;
                  const fee = fac.ownership === 'public' ? 45 : 110;
                  return (
                    <div
                      key={fac.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display font-bold text-xs sm:text-sm text-white leading-snug">
                              {fac.name}
                            </div>
                            <div className="text-[10px] text-slate-400 capitalize">
                              {fac.type.replace(/_/g, ' ')} · {fac.ownership} · Est. ${fee}/visit
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono-tabular text-slate-200 shrink-0">
                            Q:{fac.waitingQueueCount}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {fac.departments.map((d) => (
                            <span
                              key={d}
                              className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/25 text-[9px] font-semibold text-sky-200"
                            >
                              {DEPT_LABELS[d]}
                            </span>
                          ))}
                        </div>

                        {fac.totalBeds > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <BedDouble className="w-3 h-3 text-emerald-400" />
                                Beds {fac.availableBeds}/{fac.totalBeds}
                              </span>
                              <span>Supplies {fac.medicalSupplyStock}/{fac.maxSupplyStock}</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-400"
                                style={{ width: `${bedPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => quickOpenRegister(fac.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-display font-bold text-slate-100 cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          Register
                        </button>
                        <button
                          type="button"
                          onClick={() => quickOpenSchedule(fac.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[11px] font-display font-bold text-slate-950 cursor-pointer"
                        >
                          <CalendarClock className="w-3 h-3" />
                          Schedule
                        </button>
                        {fac.departments.includes('emergency') && (
                          <button
                            type="button"
                            onClick={() => {
                              const d = eco110.healthcare.dispatchAmbulance(
                                fac.id,
                                currentDistrict || 'Vice Bay Central',
                                eco110.getCurrentDay()
                              );
                              commit('ok', `Ambulance ${d.dispatchId} dispatched to ${d.districtLabel}.`);
                            }}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-[11px] font-display font-bold text-white cursor-pointer"
                            title="Dispatch EMS Ambulance"
                          >
                            <Ambulance className="w-3 h-3" />
                            EMS
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: PATIENT REGISTRATION DIALOGUE */}
          {tab === 'register' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3" data-testid="medical-panel-register">
              <form
                onSubmit={handleRegisterSubmit}
                className="md:col-span-3 rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-display font-bold text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Patient Registration Intake (Fictional)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1 text-[11px] text-slate-300">
                    <span>Full Name</span>
                    <input
                      type="text"
                      data-testid="medical-reg-name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Phoenix Carter"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-slate-300">
                    <span>Emergency Contact</span>
                    <input
                      type="text"
                      data-testid="medical-reg-emergency"
                      value={regEmergencyContact}
                      onChange={(e) => setRegEmergencyContact(e.target.value)}
                      placeholder="e.g. Celeste Morgan"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-slate-300">
                    <span>Age Group</span>
                    <select
                      value={regAgeGroup}
                      onChange={(e) => setRegAgeGroup(e.target.value as PatientProfile110['ageGroup'])}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                    >
                      {AGE_GROUPS.map((ag) => (
                        <option key={ag} value={ag}>{ag}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-[11px] text-slate-300">
                    <span>Blood Group</span>
                    <select
                      value={regBloodGroup}
                      onChange={(e) => setRegBloodGroup(e.target.value as PatientProfile110['bloodGroup'])}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-[11px] text-slate-300">
                  <span>Preferred Facility</span>
                  <select
                    value={regFacilityId}
                    onChange={(e) => setRegFacilityId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1 text-[11px] text-slate-300">
                  <span>Coverage Plan</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {INSURANCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegInsurance(opt.id)}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          regInsurance === opt.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1 text-[11px] text-slate-300">
                  <span>Optional Note</span>
                  <input
                    type="text"
                    value={regNote}
                    onChange={(e) => setRegNote(e.target.value)}
                    placeholder="Optional fictional intake note"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                  />
                </label>

                <button
                  type="submit"
                  data-testid="medical-reg-submit-btn"
                  className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  Save Patient Registration
                </button>
              </form>

              <div className="md:col-span-2 rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2">
                <div className="text-xs font-display font-bold text-white">
                  Registered Patients ({patients.length})
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {patients.map((p) => (
                    <div
                      key={p.patientId}
                      className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">{p.fullName}</span>
                        <span className="text-[9px] font-mono-tabular text-sky-300 shrink-0">{p.patientId}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {p.ageGroup} · Blood {p.bloodGroup} · {p.insuranceType.replace('_', ' ')}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        Contact: {p.emergencyContact}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSchedPatientName(p.fullName);
                          setSchedFacilityId(p.registeredFacilityId);
                          setTab('schedule');
                        }}
                        className="mt-1 text-[10px] font-bold text-sky-300 hover:text-sky-200 underline cursor-pointer"
                      >
                        Schedule Visit →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: APPOINTMENT SCHEDULING */}
          {tab === 'schedule' && (
            <form
              onSubmit={handleScheduleSubmit}
              data-testid="medical-panel-schedule"
              className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-display font-bold text-white">
                  <Stethoscope className="w-4 h-4 text-sky-400" />
                  Schedule Appointment
                </div>
                <span className="text-[11px] font-mono-tabular font-bold text-emerald-300">
                  Visit Fee: ${estimatedFee}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="space-y-1 text-[11px] text-slate-300">
                  <span>Patient</span>
                  <select
                    value={schedPatientName}
                    onChange={(e) => setSchedPatientName(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                  >
                    {patients.map((p) => (
                      <option key={p.patientId} value={p.fullName}>
                        {p.fullName} ({p.patientId})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[11px] text-slate-300">
                  <span>Healthcare Facility</span>
                  <select
                    data-testid="medical-sched-facility"
                    value={selectedFacility.id}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const nextFac = facilities.find((f) => f.id === nextId);
                      setSchedFacilityId(nextId);
                      if (nextFac && !nextFac.departments.includes(schedDept)) {
                        setSchedDept(nextFac.departments[0]);
                      }
                      setSchedDoctor('');
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.ownership === 'public' ? '$45' : '$110'})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[11px] text-slate-300">
                  <span>Department</span>
                  <select
                    data-testid="medical-sched-dept"
                    value={validDept}
                    onChange={(e) => {
                      setSchedDept(e.target.value as MedicalDepartment110);
                      setSchedDoctor('');
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                  >
                    {selectedFacility.departments.map((d) => (
                      <option key={d} value={d}>{DEPT_LABELS[d]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[11px] text-slate-300">
                  <span>Clinician</span>
                  <select
                    value={selectedDoctor}
                    onChange={(e) => setSchedDoctor(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                  >
                    {availableDoctors.map((doc) => (
                      <option key={doc} value={doc}>{doc}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-1.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  Select Time Slot
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {APPOINTMENT_TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      data-testid={`medical-slot-${slot.replace(/\s|:/g, '-').toLowerCase()}`}
                      onClick={() => setSchedSlot(slot)}
                      className={`py-1.5 px-1 rounded-lg border text-[10px] font-mono-tabular font-bold cursor-pointer ${
                        schedSlot === slot
                          ? 'bg-sky-500 border-sky-300 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1 text-[11px] text-slate-300">
                <span>Reason for Visit</span>
                <select
                  value={schedReason}
                  onChange={(e) => setSchedReason(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-sky-400"
                >
                  {VISIT_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                data-testid="medical-sched-submit-btn"
                className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm Appointment (${estimatedFee} via Bank Account)
              </button>
            </form>
          )}

          {/* TAB 4: RECORDS & EMS */}
          {tab === 'records' && (
            <div className="space-y-3" data-testid="medical-panel-records">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-display font-bold text-white">
                    Appointments & Patient Status ({appointments.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('schedule')}
                    className="text-[11px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    + New Visit
                  </button>
                </div>

                {appointments.length === 0 ? (
                  <div className="text-xs text-slate-500 py-3">
                    No appointments scheduled yet. Register a patient or book a visit to see records here.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {appointments.map((a) => (
                      <div
                        key={a.appointmentId}
                        className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-white">{a.patientName}</span>
                            <span className="text-[10px] font-mono-tabular text-sky-300">{a.appointmentId}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                a.status === 'discharged'
                                  ? 'bg-slate-800 text-slate-400'
                                  : a.status === 'admitted'
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : a.status === 'in_consultation'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {a.status.replace('_', ' ')}
                              {a.roomNumber ? ` · ${a.roomNumber}` : ''}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {a.facilityName} · {DEPT_LABELS[a.department]}
                            {a.timeSlot ? ` · ${a.timeSlot}` : ''}
                            {a.doctorName ? ` · ${a.doctorName}` : ''}
                          </div>
                          {a.visitReason && (
                            <div className="text-[10px] text-slate-500">{a.visitReason}</div>
                          )}
                        </div>
                        {a.status !== 'discharged' && (
                          <div className="flex flex-wrap gap-1.5 shrink-0">
                            {a.status === 'scheduled' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const r = eco110.healthcare.startConsultation(a.appointmentId);
                                    commit(r.ok ? 'ok' : 'err', r.message);
                                  }}
                                  className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-bold cursor-pointer"
                                >
                                  Start Consult
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const r = eco110.healthcare.cancelAppointment(a.appointmentId);
                                    if (r.ok) {
                                      applyBankLedgerDelta(
                                        r.refundFee,
                                        `Medical appointment refund ${a.appointmentId}`
                                      );
                                    }
                                    commit(r.ok ? 'ok' : 'err', r.message);
                                  }}
                                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {(a.status === 'scheduled' || a.status === 'in_consultation') && (
                              <button
                                type="button"
                                onClick={() => {
                                  const r = eco110.healthcare.admitAppointment(a.appointmentId);
                                  commit(r.ok ? 'ok' : 'err', r.message);
                                }}
                                className="px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                              >
                                Admit
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const r = eco110.healthcare.dischargeAppointment(a.appointmentId);
                                commit(r.ok ? 'ok' : 'err', r.message);
                              }}
                              className="px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                            >
                              Discharge
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1.5">
                <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
                  <Ambulance className="w-3.5 h-3.5 text-rose-400" />
                  Ambulance Dispatch Log ({dispatches.length})
                </div>
                {dispatches.length === 0 ? (
                  <div className="text-[11px] text-slate-500">No EMS dispatches logged yet.</div>
                ) : (
                  <div className="space-y-1 text-[11px] font-mono-tabular text-slate-300">
                    {dispatches.slice(0, 6).map((d) => (
                      <div key={d.dispatchId} className="flex justify-between gap-2">
                        <span className="truncate">{d.dispatchId} · {d.districtLabel}</span>
                        <span className="text-emerald-400 shrink-0">{d.status.replace('_', ' ')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-slate-800 bg-slate-950/90 text-[10px] text-slate-500 text-center shrink-0">
          Fictional in-game healthcare & scheduling simulation only. No real-world medical advice or external services.
        </div>
      </div>
    </div>
  );
};
