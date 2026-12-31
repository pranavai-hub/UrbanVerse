'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  Droplets,
  Flame,
  GraduationCap,
  Landmark,
  Recycle,
  ShieldAlert,
  Sun,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import { TransactionCategory } from '../../game/economy/EconomyManager';
import { WorldEcosystemPhase111To115 } from '../../game/economy/worldEcosystemPhase111To115';
import { AcademicActivityType111 } from '../../game/economy/educationCampusPhase111';
import { ComplaintCategory112, CivicServiceType112 } from '../../game/economy/governmentCivicPhase112';
import { IncidentType113 } from '../../game/economy/emergencyServicesPhase113';

export type CivicInfraTab = 'education' | 'government' | 'emergency' | 'energy' | 'water';

interface EcosystemPhases111To115TabsProps {
  tab: CivicInfraTab;
  eco115: WorldEcosystemPhase111To115;
  bankBalance: number;
  day: number;
  hour: number;
  weather: string;
  season: string;
  applyStoreBalanceChange: (
    deltaCredits: number,
    deltaBank: number,
    category: TransactionCategory,
    description: string
  ) => void;
  onFeedback: (msg: string) => void;
  onMutate: () => void;
}

export const EcosystemPhases111To115Tabs: React.FC<EcosystemPhases111To115TabsProps> = ({
  tab,
  eco115,
  bankBalance,
  day,
  hour,
  weather,
  season,
  applyStoreBalanceChange,
  onFeedback,
  onMutate,
}) => {
  const [selectedActivity, setSelectedActivity] = useState<AcademicActivityType111>('science_exhibition');
  const [complaintCat, setComplaintCat] = useState<ComplaintCategory112>('damaged_road');
  const [serviceType, setServiceType] = useState<CivicServiceType112>('public_certificate');
  const [incidentType, setIncidentType] = useState<IncidentType113>('fire_alert');

  const notifyAndSave = (msg: string) => {
    eco115.saveToLocalStorage();
    onFeedback(msg);
    onMutate();
  };

  if (tab === 'education') {
    const institutions = eco115.education.getInstitutions();
    const npcs = eco115.education.getCampusNpcs();
    const enrollments = eco115.education.getEnrollments();
    const events = eco115.education.getEvents();
    const audit = eco115.education.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-education">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Institutions</div>
            <div className="text-white font-display font-bold">{audit.institutionCount} ({audit.enterableCount} Enterable)</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Enrolled Students</div>
            <div className="text-sky-300 font-display font-bold">{audit.totalStudents.toLocaleString()}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Faculty & Staff</div>
            <div className="text-emerald-300 font-display font-bold">{audit.totalFaculty}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">City Skill Index</div>
            <div className="text-amber-300 font-display font-bold">{audit.skillIndexPct}%</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-xs">
          <span className="text-slate-400 font-semibold">Campus Activity:</span>
          <select
            value={selectedActivity}
            onChange={(e) => setSelectedActivity(e.target.value as AcademicActivityType111)}
            className="rounded bg-slate-900 border border-slate-700 px-2 py-1 text-white"
          >
            <option value="classroom_lesson">Classroom Lesson</option>
            <option value="lab_demo">Safe Lab Demo</option>
            <option value="library_research">Library Research</option>
            <option value="competition">Academic Olympiad</option>
            <option value="science_exhibition">Science Exhibition</option>
            <option value="sports_event">Sports Event</option>
            <option value="cultural_program">Cultural Programme</option>
            <option value="graduation">Graduation Ceremony</option>
          </select>
          <span className="text-[11px] text-slate-500">Pick an institution below to enroll (with optional scholarship) or host events.</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {institutions.map((inst) => (
            <div key={inst.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 flex flex-col gap-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-white flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
                    {inst.name}
                  </div>
                  <div className="text-[11px] text-slate-400 capitalize">
                    {inst.type.replace(/_/g, ' ')} · {inst.settlementId.replace(/_/g, ' ')} · {inst.enrolledStudents}/{inst.capacity} students
                  </div>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono-tabular text-[10px]">
                  {inst.satisfactionPct}%
                </span>
              </div>
              <div className="text-[11px] text-slate-300">
                Facilities: {inst.facilities.slice(0, 4).join(', ')} · Bus: {inst.busRoutes[0]}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-auto">
                <button
                  type="button"
                  data-testid={`edu-enroll-${inst.id}`}
                  onClick={() => {
                    const res = eco115.education.enrollInProgram(inst.id, 'Phoenix Carter', 'Civic Studies', bankBalance, day, true);
                    if (res.ok && res.chargedFee > 0) {
                      applyStoreBalanceChange(0, -res.chargedFee, 'Civic Service', `Tuition at ${inst.name} (${res.enrollment?.enrollmentId})`);
                    }
                    notifyAndSave(res.message);
                  }}
                  className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                >
                  Enroll (${Math.round(inst.tuitionPerTerm * 0.6)} w/ Aid)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = eco115.education.hostActivity(inst.id, selectedActivity, day);
                    notifyAndSave(res.message);
                  }}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-[11px] cursor-pointer"
                >
                  Host Activity
                </button>
              </div>
            </div>
          ))}
        </div>

        {(enrollments.length > 0 || events.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5">
              <div className="font-display font-bold text-white flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                Active Enrollments ({enrollments.length})
              </div>
              {enrollments.slice(0, 5).map((e) => (
                <div key={e.enrollmentId} className="flex items-center justify-between gap-2 bg-slate-900/70 rounded px-2 py-1.5">
                  <div>
                    <div className="text-white font-semibold">{e.program} · {e.enrollmentId}</div>
                    <div className="text-[11px] text-slate-400">{e.institutionName} · {e.gradeLabel} ({e.progressPct}%)</div>
                  </div>
                  {e.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => notifyAndSave(eco115.education.advanceEnrollment(e.enrollmentId).message)}
                      className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-[10px] cursor-pointer shrink-0"
                    >
                      {e.status === 'enrolled' ? 'Schedule Exam' : 'Graduate'}
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5">
              <div className="font-display font-bold text-white">Campus NPC Roster & Recent Events</div>
              {events.slice(0, 3).map((ev) => (
                <div key={ev.eventId} className="text-[11px] text-emerald-300 bg-slate-900/70 rounded px-2 py-1">
                  {ev.title} — {ev.institutionName} ({ev.participants} attendees)
                </div>
              ))}
              {npcs.slice(0, 4).map((n) => (
                <div key={n.id} className="text-[11px] text-slate-300 flex justify-between gap-2">
                  <span className="font-semibold text-white">{n.name} ({n.role.replace('_', ' ')})</span>
                  <span className="text-slate-400">{n.scheduleSummary}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (tab === 'government') {
    const offices = eco115.government.getOffices();
    const complaints = eco115.government.getComplaints();
    const requests = eco115.government.getRequests();
    const proposals = eco115.government.getProposals();
    const notices = eco115.government.getNotices();
    const audit = eco115.government.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-government">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Civic Offices</div>
            <div className="text-white font-display font-bold">{audit.officeCount} ({audit.totalStaff} Staff)</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Open Complaints</div>
            <div className="text-amber-300 font-display font-bold">{audit.openComplaints}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Civic Trust</div>
            <div className="text-emerald-300 font-display font-bold">{audit.civicTrustPct}%</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Municipal Revenue</div>
            <div className="text-sky-300 font-display font-bold">${audit.totalRevenue.toLocaleString()}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2">
            <div className="font-display font-bold text-white flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-sky-400" />
              Submit Fictional Civic Request
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as CivicServiceType112)}
                className="flex-1 min-w-[160px] rounded bg-slate-900 border border-slate-700 px-2 py-1.5 text-white"
              >
                <option value="public_certificate">Public Certificate ($25)</option>
                <option value="civil_record_sim">Civil Record Simulation ($20)</option>
                <option value="property_registration">Property Registration ($120)</option>
                <option value="business_registration">Business Registration ($160)</option>
                <option value="municipal_tax">Municipal Tax Filing ($95)</option>
                <option value="info_request">Public Info Request ($0)</option>
                <option value="service_appointment">Service Appointment ($10)</option>
              </select>
              <button
                type="button"
                data-testid="gov-submit-service-btn"
                onClick={() => {
                  const res = eco115.government.submitServiceRequest('gov_vb_service_centre', serviceType, 'Phoenix Carter', `Civic request (${serviceType})`, bankBalance, day);
                  if (res.ok && res.fee > 0) {
                    applyStoreBalanceChange(0, -res.fee, 'Civic Service', `Municipal fee (${res.request?.requestId})`);
                  }
                  notifyAndSave(res.message);
                }}
                className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
              >
                File Request
              </button>
            </div>
            {requests.slice(0, 3).map((r) => (
              <div key={r.requestId} className="text-[11px] flex justify-between gap-2 bg-slate-900/70 rounded px-2 py-1">
                <span className="text-white">{r.requestId} · {r.serviceType.replace(/_/g, ' ')}</span>
                <span className="text-emerald-300 uppercase">{r.status}</span>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2">
            <div className="font-display font-bold text-white flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-amber-300" />
              Public Complaint Workflow (5 Stages)
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={complaintCat}
                onChange={(e) => setComplaintCat(e.target.value as ComplaintCategory112)}
                className="flex-1 min-w-[160px] rounded bg-slate-900 border border-slate-700 px-2 py-1.5 text-white"
              >
                <option value="damaged_road">Damaged Road</option>
                <option value="streetlight_failure">Streetlight Failure</option>
                <option value="water_supply">Water Supply Issue</option>
                <option value="waste_collection">Waste Collection</option>
                <option value="traffic_infra">Traffic Infrastructure</option>
                <option value="facility_maintenance">Facility Maintenance</option>
              </select>
              <button
                type="button"
                data-testid="gov-submit-complaint-btn"
                onClick={() => {
                  const c = eco115.government.submitComplaint(complaintCat, 'Ocean Drive', `Citizen report: ${complaintCat.replace(/_/g, ' ')}`, day);
                  notifyAndSave(`Logged ${c.complaintId} -> routed to ${c.department}.`);
                }}
                className="px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold cursor-pointer"
              >
                Report Issue
              </button>
            </div>
            {complaints.slice(0, 4).map((c) => (
              <div key={c.complaintId} className="flex items-center justify-between gap-2 bg-slate-900/70 rounded px-2 py-1.5 text-[11px]">
                <div>
                  <span className="text-white font-semibold">{c.complaintId}</span> · {c.department}
                  <div className="text-slate-400 capitalize">Stage: {c.stage}</div>
                </div>
                {c.stage !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco115.government.advanceComplaint(c.complaintId).message)}
                    className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] cursor-pointer"
                  >
                    Advance →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5">
            <div className="font-display font-bold text-white">Urban Planning Proposals</div>
            {proposals.map((p) => (
              <div key={p.proposalId} className="flex items-center justify-between gap-2 bg-slate-900/70 rounded px-2 py-1.5 text-[11px]">
                <div>
                  <div className="text-white font-semibold">{p.title}</div>
                  <div className="text-slate-400">{p.zoneLabel} · ${p.estimatedBudget.toLocaleString()} · {p.status.replace(/_/g, ' ')}</div>
                </div>
                {p.status !== 'under_construction' && (
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco115.government.approveProposal(p.proposalId).message)}
                    className="px-2 py-1 rounded bg-sky-500/20 text-sky-300 font-bold text-[10px] cursor-pointer shrink-0"
                  >
                    Advance
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5">
            <div className="font-display font-bold text-white">Public Notices & Offices ({offices.length})</div>
            {notices.map((n) => (
              <div key={n.id} className="text-[11px] bg-slate-900/70 rounded px-2 py-1">
                <span className="font-semibold text-white">{n.title}</span> — <span className="text-slate-400">{n.summary}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'emergency') {
    const stations = eco115.emergency.getStations();
    const incidents = eco115.emergency.getIncidents();
    const audit = eco115.emergency.getAuditSummary();

    return (
      <div className="space-y-3" data-testid="hub-panel-emergency">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Stations</div>
            <div className="text-white font-display font-bold">{audit.stationCount} ({audit.totalPersonnel} Staff)</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Fleet Ready</div>
            <div className="text-emerald-300 font-display font-bold">{audit.vehiclesAvailable}/{audit.vehiclesTotal}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Active Incidents</div>
            <div className="text-rose-300 font-display font-bold">{audit.activeIncidents}</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Avg Response</div>
            <div className="text-sky-300 font-display font-bold">{audit.avgResponseMin} min</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-400" />
          <span className="font-semibold text-white">Central Dispatch (Fictional):</span>
          <select
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value as IncidentType113)}
            className="rounded bg-slate-900 border border-slate-700 px-2 py-1 text-white"
          >
            <option value="fire_alert">Building Fire Alert</option>
            <option value="road_accident">Road Accident Response</option>
            <option value="medical_assist">Medical Assistance</option>
            <option value="missing_person">Missing-Person Report</option>
            <option value="public_safety">Public Safety Notice</option>
            <option value="infra_emergency">Infrastructure Emergency</option>
            <option value="weather_alert">Weather-Related Response</option>
          </select>
          <button
            type="button"
            data-testid="em-dispatch-btn"
            onClick={() => {
              const res = eco115.emergency.createIncident(incidentType, 'Ocean Drive', `Simulated ${incidentType.replace(/_/g, ' ')}`, day);
              notifyAndSave(res.message);
            }}
            className="px-3 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white font-bold cursor-pointer"
          >
            Dispatch Unit
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {stations.map((s) => (
            <div key={s.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-white flex items-center gap-1.5">
                  {s.department === 'fire_rescue' ? <Flame className="w-3.5 h-3.5 text-orange-400" /> : <ShieldAlert className="w-3.5 h-3.5 text-sky-400" />}
                  {s.name}
                </span>
                <span className="text-[11px] font-mono-tabular text-emerald-300">{s.vehiclesAvailable}/{s.vehiclesTotal} fleet</span>
              </div>
              <div className="text-[11px] text-slate-400 capitalize">
                {s.type.replace(/_/g, ' ')} · {s.personnelOnDuty} on duty · {s.shiftLabel}
              </div>
            </div>
          ))}
        </div>

        {incidents.length > 0 && (
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-xs">
            <div className="font-display font-bold text-white">Active & Recent Dispatch Log</div>
            {incidents.slice(0, 6).map((inc) => (
              <div key={inc.incidentId} className="flex items-center justify-between gap-2 bg-slate-900/70 rounded px-2 py-1.5 text-[11px]">
                <div>
                  <span className="text-white font-semibold">{inc.incidentId}</span> · {inc.type.replace(/_/g, ' ')} — {inc.assignedStationName}
                  <div className="text-slate-400 capitalize">Status: {inc.status.replace('_', ' ')} · ETA {inc.responseEtaMin}m</div>
                </div>
                {inc.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco115.emergency.advanceIncident(inc.incidentId).message)}
                    className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] cursor-pointer"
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

  if (tab === 'energy') {
    const facilities = eco115.energy.getFacilities();
    const outages = eco115.energy.getOutages();
    const live = eco115.energy.computeLiveGridMetrics({ hour, weather, season });

    return (
      <div className="space-y-3" data-testid="hub-panel-energy">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Live Output / Demand</div>
            <div className="text-white font-display font-bold">{live.totalOutputMw} / {live.demandMw} MW</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Renewable Share</div>
            <div className="text-emerald-300 font-display font-bold">{live.renewableSharePct}% ({live.rooftopSolarMw} MW solar)</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Grid Reliability</div>
            <div className="text-sky-300 font-display font-bold">{live.reliabilityPct}%</div>
          </div>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
            <div className="text-slate-400">Grid Status</div>
            <div className={`font-display font-bold ${live.activeOutages > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>{live.gridStatus}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            data-testid="energy-solar-btn"
            onClick={() => notifyAndSave(eco115.energy.installRooftopSolar(6).message)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
          >
            <Sun className="w-3.5 h-3.5" />
            Add Rooftop Solar (+6 MW)
          </button>
          <button
            type="button"
            data-testid="energy-outage-btn"
            onClick={() => {
              const o = eco115.energy.reportOutage('Harbor Substation', 'weather_disruption', day);
              notifyAndSave(`Simulated outage alert ${o.outageId} logged for ${o.zoneLabel}.`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            Simulate Outage Drill
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {facilities.map((f) => (
            <div key={f.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2">
              <div>
                <div className="font-display font-bold text-white">{f.name}</div>
                <div className="text-[11px] text-slate-400 capitalize">
                  {f.type.replace(/_/g, ' ')} · {f.capacityMw} MW · {f.renewable ? 'Renewable' : 'Thermal'} · {f.conditionPct}% cond.
                </div>
              </div>
              <button
                type="button"
                onClick={() => notifyAndSave(eco115.energy.performMaintenance(f.id).message)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer shrink-0"
              >
                <Wrench className="w-3 h-3" />
                Maintain
              </button>
            </div>
          ))}
        </div>

        {outages.length > 0 && (
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-xs">
            <div className="font-display font-bold text-white">Outage & Restoration Queue</div>
            {outages.slice(0, 5).map((o) => (
              <div key={o.outageId} className="flex items-center justify-between gap-2 bg-slate-900/70 rounded px-2 py-1.5 text-[11px]">
                <span className="text-white">{o.outageId} · {o.zoneLabel} ({o.cause.replace(/_/g, ' ')}) — <strong className="capitalize text-amber-300">{o.stage}</strong></span>
                {o.stage !== 'restored' && (
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco115.energy.advanceOutage(o.outageId).message)}
                    className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] cursor-pointer"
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

  // Water, Drainage & Waste (Phase 115)
  const facilities = eco115.waterWaste.getFacilities();
  const routes = eco115.waterWaste.getRoutes();
  const alerts = eco115.waterWaste.getAlerts();
  const audit = eco115.waterWaste.getAuditSummary();
  const liveWater = eco115.waterWaste.computeLiveDrainageAndWater(weather);

  return (
    <div className="space-y-3" data-testid="hub-panel-water">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Water Quality</div>
          <div className="text-sky-300 font-display font-bold">{liveWater.waterQualityAvgPct}%</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Drainage ({weather})</div>
          <div className="text-amber-300 font-display font-bold">{liveWater.drainageLoadPct}% Load</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Recycled / Compost</div>
          <div className="text-emerald-300 font-display font-bold">{audit.recycledTonsTotal}t / {audit.compostTonsTotal}t</div>
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
          <div className="text-slate-400">Cleanliness Index</div>
          <div className="text-white font-display font-bold">{audit.cleanlinessIndexPct}%</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          data-testid="water-route-btn"
          onClick={() => {
            const r = eco115.waterWaste.dispatchWasteRoute('Coastal & Market Sweep', 'Garbage Truck GT-08', day);
            notifyAndSave(`Dispatched ${r.routeId} (${r.vehicleLabel}) for ${r.label}.`);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
        >
          <Truck className="w-3.5 h-3.5" />
          Dispatch Sanitation Route
        </button>
        <button
          type="button"
          data-testid="water-recycle-btn"
          onClick={() => notifyAndSave(eco115.waterWaste.runRecyclingCycle(15).message)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
        >
          <Recycle className="w-3.5 h-3.5" />
          Run Recycling Batch (15t)
        </button>
        <button
          type="button"
          onClick={() => {
            const a = eco115.waterWaste.raiseSanitationAlert('drainage_alert', 'Ocean Drive', day);
            notifyAndSave(`Raised ${a.alertId} (${a.districtLabel}).`);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer"
        >
          <Droplets className="w-3.5 h-3.5 text-sky-300" />
          Log Drainage Alert
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
        {facilities.map((f) => (
          <div key={f.id} className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1">
            <div className="font-display font-bold text-white">{f.name}</div>
            <div className="text-[11px] text-slate-400 capitalize">
              {f.type.replace(/_/g, ' ')} · Load {f.currentLoadPct}% · Quality {f.waterQualityPct}% · Cond {f.conditionPct}%
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1">
          <div className="font-display font-bold text-white">Active Collection Routes ({routes.length})</div>
          {routes.slice(0, 5).map((r) => (
            <div key={r.routeId} className="text-[11px] flex justify-between gap-2 text-slate-300">
              <span>{r.routeId} · {r.label} ({r.vehicleLabel})</span>
              <span className="text-sky-300 capitalize">{r.status}</span>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1">
          <div className="font-display font-bold text-white">Municipal Sanitation Alerts ({alerts.length})</div>
          {alerts.length === 0 ? (
            <div className="text-[11px] text-slate-400">No active drainage or waste alerts.</div>
          ) : (
            alerts.slice(0, 5).map((a) => (
              <div key={a.alertId} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-200">{a.alertId} · {a.districtLabel} ({a.type.replace(/_/g, ' ')})</span>
                {a.status === 'active' ? (
                  <button
                    type="button"
                    onClick={() => notifyAndSave(eco115.waterWaste.resolveSanitationAlert(a.alertId).message)}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] cursor-pointer"
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="text-emerald-400">resolved</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
