import React, { useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  Building2,
  CheckCircle2,
  FileText,
  Flame,
  Gavel,
  MapPin,
  MessageSquare,
  Radio,
  Scale,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import {
  EMERGENCY_SERVICE_STATIONS,
  ISLAND_COURTHOUSES,
  IncidentCategory,
  POLICE_DEPARTMENTS,
  POLICE_OFFICER_NPCS,
  getActiveOfficerScheduleSlot,
  getOfficerContextDialogue,
  getOfficerSimulationTier,
} from '../../game/law/LawEnforcementSystem';

type LawModalSubTab = 'overview' | 'incidents' | 'courts' | 'officers' | 'emergency';

export const LawEnforcementModal: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const playerPos = useGameStore((s) => s.playerPos);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const credits = useGameStore((s) => s.credits);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const law = useGameStore((s) => s.law);

  const reportOrLogIncident = useGameStore((s) => s.reportOrLogIncident);
  const payOutstandingFine = useGameStore((s) => s.payOutstandingFine);
  const scheduleLegalAppointment = useGameStore((s) => s.scheduleLegalAppointment);
  const attendCourtHearing = useGameStore((s) => s.attendCourtHearing);
  const completeCommunityServiceShift = useGameStore((s) => s.completeCommunityServiceShift);
  const clearLocalAlertViaStationInteraction = useGameStore(
    (s) => s.clearLocalAlertViaStationInteraction
  );
  const speakWithPoliceOfficer = useGameStore((s) => s.speakWithPoliceOfficer);
  const dispatchEmergencyResponse = useGameStore((s) => s.dispatchEmergencyResponse);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);

  const [subTab, setSubTab] = useState<LawModalSubTab>('overview');
  const [selectedOfficerId, setSelectedOfficerId] = useState<string>(POLICE_OFFICER_NPCS[0].id);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const selectedOfficer =
    POLICE_OFFICER_NPCS.find((o) => o.id === selectedOfficerId) ?? POLICE_OFFICER_NPCS[0];
  const officerDialogue = getOfficerContextDialogue(selectedOfficer, law, timeOfDay, weather);

  const handleLogPresetIncident = (category: IncidentCategory) => {
    const presets: Record<
      IncidentCategory,
      Parameters<typeof reportOrLogIncident>[0]
    > = {
      vehicle_incident: {
        incidentType: 'vehicle_incident',
        title: 'Ocean Drive Crosswalk Traffic Citation',
        departmentId: 'dept_highway_patrol',
        locationName: 'Ocean Drive North Corridor',
        involvedCharacters: ['Phoenix Carter', 'Capt. Derek Hollis'],
        severity: 'Moderate',
        witnessName: 'Sgt. Nadia Chen',
        witnessRole: 'VBPD Traffic Supervisor',
        witnessStatement: 'Recorded abrupt lane merge near north crosswalk beacon.',
        evidenceLabel: 'Highway Radar Calibration Slip',
        evidenceCategory: 'Traffic Telemetry',
        evidenceSummary: 'Automated speed camera frame logged along Ocean Drive.',
        fineAmount: 240,
        storyConsequenceSummary:
          'Prompt fine payment or Municipal Court hearing preserves clean driving privileges.',
      },
      business_dispute: {
        incidentType: 'business_dispute',
        title: 'Metrovale Freight Contract Arbitration Filing',
        departmentId: 'dept_metrovale_pd',
        locationName: 'Metrovale Financial Core',
        involvedCharacters: ['Phoenix Carter', 'Richard', 'Lt. Priya Sharma'],
        severity: 'Moderate',
        witnessName: 'Dev Kapoor',
        witnessRole: 'Financial Analyst',
        witnessStatement: 'Verified commercial invoice discrepancy submitted for mediation.',
        evidenceLabel: 'Commercial Ledger Extract',
        evidenceCategory: 'Civic Document',
        evidenceSummary: 'Audited commercial freight receipt awaiting settlement.',
        fineAmount: 320,
        storyConsequenceSummary:
          'Resolving at Metrovale High Court reinforces lawful corporate reputation.',
      },
      public_disturbance: {
        incidentType: 'public_disturbance',
        title: 'Marina Boardwalk Crowd & Noise Report',
        departmentId: 'dept_vice_bay_pd',
        locationName: 'Vice Bay Marina Promenade',
        involvedCharacters: ['Phoenix Carter', 'Officer Marcus Reed'],
        severity: 'Minor',
        witnessName: 'Officer Marcus Reed',
        witnessRole: 'Foot Patrol Officer',
        witnessStatement: 'Issued standard noise & crowd clearance advisory after dock gathering.',
        evidenceLabel: 'Marina Patrol Check-In Log',
        evidenceCategory: 'Civic Document',
        evidenceSummary: 'Routine public safety advisory recorded near Marina Pier.',
        fineAmount: 95,
        storyConsequenceSummary: 'Minor advisory cleared easily with Community Service or fine.',
      },
      property_damage: {
        incidentType: 'property_damage',
        title: 'Public Bollard & Streetlamp Impact Report',
        departmentId: 'dept_vice_bay_pd',
        locationName: 'Bayview Plaza Turnaround',
        involvedCharacters: ['Phoenix Carter', 'Sgt. Nadia Chen'],
        severity: 'Moderate',
        witnessName: 'Arjun Mehta',
        witnessRole: 'Showroom Curator',
        witnessStatement: 'Saw bumper graze municipal bollard during tight U-turn.',
        evidenceLabel: 'Municipal Repair Assessment',
        evidenceCategory: 'Site Inspection',
        evidenceSummary: 'Estimated municipal repair voucher $380.',
        fineAmount: 380,
        storyConsequenceSummary:
          'Paying restitution restores Vice Bay Public Works standing.',
      },
      trespassing: {
        incidentType: 'trespassing',
        title: 'Port Royale Restricted Berth Entry Notice',
        departmentId: 'dept_port_security',
        locationName: 'Port Royale Container Terminal',
        involvedCharacters: ['Phoenix Carter', 'Cmdr. Rafael Santos'],
        severity: 'Major',
        witnessName: 'Cmdr. Rafael Santos',
        witnessRole: 'Port Security Commander',
        witnessStatement: 'Gate sensor logged unbadged entry onto Berth 7 loading apron.',
        evidenceLabel: 'Harbor Gate Badge Telemetry',
        evidenceCategory: 'Port Manifest',
        evidenceSummary: 'Electronic gate audit requiring Port Security or Court clearance.',
        fineAmount: 550,
        storyConsequenceSummary:
          'Temporarily activates Port Berth Hold until resolved at station or court.',
      },
      story_investigation: {
        incidentType: 'story_investigation',
        title: 'Inspector Adrian Taskforce Evidence Filing',
        departmentId: 'dept_vice_bay_pd',
        locationName: 'Vice Bay Police Precinct',
        involvedCharacters: ['Phoenix Carter', 'Inspector Adrian Vance', 'Victor Moretti'],
        severity: 'Minor',
        witnessName: 'Inspector Adrian Vance',
        witnessRole: 'Senior Investigative Inspector',
        witnessStatement: 'Catalogued corroborating civic ledger audit for Victor Moretti inquiry.',
        evidenceLabel: 'Stamped Civic Taskforce Folder',
        evidenceCategory: 'Civic Document',
        evidenceSummary: 'Fictional narrative dossier advancing Clean Harbor Accord.',
        fineAmount: 0,
        storyConsequenceSummary:
          'Strengthens Inspector Adrian cooperation & Clean Harbor story path.',
      },
    };
    const chosen = presets[category];
    reportOrLogIncident(chosen);
    setActionNotice(`Logged fictional record: ${chosen.title}`);
  };

  const statusTone =
    law.legalStatus === 'Clear Citizen'
      ? 'text-emerald-300 border-emerald-500/50 bg-emerald-500/10'
      : law.legalStatus === 'Caution Advisory' || law.legalStatus === 'Active Citation'
        ? 'text-amber-300 border-amber-500/50 bg-amber-500/10'
        : 'text-rose-300 border-rose-500/50 bg-rose-500/10';

  return (
    <div
      className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-xl p-4 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
      data-testid="law-enforcement-modal"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 sm:gap-3 border-b border-slate-800 pb-3 sm:pb-4">
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-mono-tabular text-sky-400 uppercase tracking-wider truncate">
            500 KM² ISLAND JUSTICE, POLICE & EMERGENCY NETWORK
          </div>
          <h2 className="font-display font-bold text-base sm:text-2xl text-white flex items-center gap-2 leading-tight mt-0.5">
            <Scale className="w-5 h-5 sm:w-6 sm:h-6 text-sky-400 shrink-0" />
            <span className="truncate">Law Enforcement, Courts & Civic Standing</span>
          </h2>
        </div>
        <button
          type="button"
          data-testid="law-modal-close-btn"
          onClick={() => setActiveModal('none')}
          className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer shrink-0"
        >
          CLOSE
        </button>
      </div>

      {/* Top Legal & Reputation Metrics Strip */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2.5 mt-3 sm:mt-4">
        <div className={`p-2 sm:p-2.5 rounded-lg border ${statusTone}`}>
          <div className="text-[9px] sm:text-[10px] font-mono-tabular uppercase opacity-80 truncate">
            Legal Status
          </div>
          <div className="font-display font-bold text-[11px] sm:text-sm truncate" data-testid="law-legal-status-value">
            {law.legalStatus}
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Attention
          </div>
          <div className="font-mono-tabular font-bold text-xs sm:text-sm text-sky-300" data-testid="law-attention-value">
            {law.legalAttentionLevel} / 5
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Reputation
          </div>
          <div className="font-mono-tabular font-bold text-xs sm:text-sm text-emerald-300">
            {law.publicReputation}%
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Trust
          </div>
          <div className="font-mono-tabular font-bold text-xs sm:text-sm text-violet-300">
            {law.communityTrust}%
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Fines
          </div>
          <div
            className={`font-mono-tabular font-bold text-xs sm:text-sm ${
              law.outstandingFines > 0 ? 'text-rose-400' : 'text-emerald-300'
            }`}
            data-testid="law-outstanding-fines-value"
          >
            ${law.outstandingFines.toLocaleString()}
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Inquiries
          </div>
          <div className="font-mono-tabular font-bold text-xs sm:text-sm text-amber-300">
            {law.activeInvestigationsCount} Open
          </div>
        </div>
      </div>

      {/* Action Feedback Banner */}
      {actionNotice && (
        <div
          className="mt-2.5 sm:mt-3 px-3 py-2 rounded-lg bg-sky-950/60 border border-sky-500/40 text-xs text-sky-200 flex items-center justify-between gap-2"
          data-testid="law-action-notice"
        >
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="text-sky-400 hover:text-white font-bold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex overflow-x-auto sm:flex-wrap gap-1.5 sm:gap-2 mt-3 sm:mt-4 border-b border-slate-800 pb-2.5 sm:pb-3">
        {(
          [
            { id: 'overview', label: 'Departments (6) & Status', icon: Shield },
            { id: 'incidents', label: `Incidents & Evidence (${law.incidents.length})`, icon: FileText },
            { id: 'courts', label: 'Courts, Fines & Service', icon: Gavel },
            { id: 'officers', label: `Police Officers (${POLICE_OFFICER_NPCS.length})`, icon: Users },
            { id: 'emergency', label: 'Emergency Dispatch', icon: Radio },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`law-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                active
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DEPARTMENTS & REPUTATION OVERVIEW */}
      {subTab === 'overview' && (
        <div className="mt-4 space-y-4">
          {/* Quick Settlement & Precinct Bar */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300 space-y-0.5">
              <div className="font-display font-bold text-white">
                Civic Standing & Legal Restrictions (Cash + Bank: ${(credits + bankBalance).toLocaleString()})
              </div>
              <div className="text-slate-400">
                Community Service Completed: {law.completedCommunityServiceShifts}{' '}
                {law.completedCommunityServiceShifts === 1 ? 'shift' : 'shifts'} · Officer Interactions:{' '}
                {law.officerInteractionsCount}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="law-precinct-checkin-btn"
                onClick={() => {
                  clearLocalAlertViaStationInteraction();
                  setActionNotice('Checked in at Vice Bay Police Station public desk.');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-display font-bold text-white cursor-pointer"
              >
                Precinct Desk Check-In
              </button>
              <button
                type="button"
                data-testid="law-community-service-quick-btn"
                onClick={() => {
                  completeCommunityServiceShift();
                  setActionNotice('Completed Civic Community Service shift (+$150 stipend & +5% Trust).');
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-display font-bold text-white cursor-pointer"
              >
                Civic Service (+$150)
              </button>
              {law.outstandingFines > 0 && (
                <button
                  type="button"
                  data-testid="law-pay-all-fines-btn"
                  onClick={() => {
                    const res = payOutstandingFine();
                    setActionNotice(res.message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-display font-bold text-slate-950 cursor-pointer"
                >
                  Pay All Fines (${law.outstandingFines.toLocaleString()})
                </button>
              )}
            </div>
          </div>

          {/* Restrictions & Story Consequences */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-display font-bold text-sky-300 uppercase flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Permits & Legal Restrictions
              </div>
              {law.legalRestrictions.map((r) => (
                <div
                  key={r.id}
                  className={`p-2.5 rounded-lg border text-xs ${
                    r.active
                      ? 'bg-rose-950/35 border-rose-500/45 text-rose-200'
                      : 'bg-slate-900/90 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="font-semibold flex items-center justify-between">
                    <span>{r.title}</span>
                    <span className="font-mono-tabular text-[10px] uppercase">
                      {r.active ? 'RESTRICTED' : 'CLEARED'}
                    </span>
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">{r.reason}</div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-display font-bold text-violet-300 uppercase flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                Story & Reputation Consequences
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {law.storyConsequenceNotes.map((note, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300"
                  >
                    {note}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6 Law-Enforcement Departments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {POLICE_DEPARTMENTS.map((dept) => (
              <div
                key={dept.id}
                data-testid={`law-dept-card-${dept.id}`}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono-tabular text-sky-400 uppercase">
                      {dept.shortName} · {dept.headquartersName}
                    </div>
                    <h3 className="font-display font-bold text-sm text-white">{dept.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => fastTravelTo(dept.stationCoords.x, dept.stationCoords.z, true)}
                    className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-display font-bold text-sky-200 cursor-pointer shrink-0"
                  >
                    Travel HQ
                  </button>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {dept.jurisdictionSummary}
                </p>
                <div className="text-[11px] text-slate-400">
                  <span className="text-slate-200 font-semibold">Patrol Schedule:</span>{' '}
                  {dept.patrolScheduleSummary}
                </div>
                <div className="text-[11px] text-slate-400">
                  <span className="text-slate-200 font-semibold">Fleet:</span>{' '}
                  {dept.patrolVehicles.join(' · ')}
                </div>
                <div className="text-[11px] text-slate-400">
                  <span className="text-slate-200 font-semibold">Facilities:</span>{' '}
                  {dept.administrativeFacilities.join(', ')}
                </div>
                {dept.regionalSubStations && (
                  <div className="pt-1.5 border-t border-slate-800/80 grid grid-cols-2 gap-1 text-[10px] text-slate-300">
                    {dept.regionalSubStations.map((sub) => (
                      <div key={sub.name} className="truncate">
                        • {sub.name} ({sub.zoneLabel})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INCIDENTS, WITNESSES & FICTIONAL EVIDENCE */}
      {subTab === 'incidents' && (
        <div className="mt-4 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="text-xs font-display font-bold text-amber-300 uppercase flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Log Fictional Incident Report (Creates Record, Witness & Evidence Docket)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {(
                [
                  { id: 'vehicle_incident', label: 'Traffic Incident' },
                  { id: 'business_dispute', label: 'Business Dispute' },
                  { id: 'public_disturbance', label: 'Public Disturbance' },
                  { id: 'property_damage', label: 'Property Damage' },
                  { id: 'trespassing', label: 'Port Trespassing' },
                  { id: 'story_investigation', label: 'Story Inquiry' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`law-log-incident-${cat.id}`}
                  onClick={() => handleLogPresetIncident(cat.id)}
                  className="py-2 px-2.5 rounded-lg bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400/50 text-[11px] font-display font-bold text-slate-200 cursor-pointer"
                >
                  + {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {law.incidents.map((inc) => (
              <div
                key={inc.id}
                data-testid={`law-incident-card-${inc.id}`}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono-tabular text-sky-400 uppercase">
                      {inc.id} · {inc.departmentName} · {inc.timestampLabel}
                    </div>
                    <h4 className="font-display font-bold text-sm text-white">{inc.title}</h4>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      {inc.locationName} · Involved: {inc.involvedCharacters.join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold uppercase border ${
                        inc.severity === 'Major'
                          ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                          : inc.severity === 'Moderate'
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                            : 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                      }`}
                    >
                      {inc.severity}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold uppercase border ${
                        inc.investigationStatus === 'Resolved'
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                          : 'bg-violet-500/15 border-violet-500/50 text-violet-300'
                      }`}
                    >
                      {inc.investigationStatus}
                    </span>
                  </div>
                </div>

                {/* Witness Statements & Evidence */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-semibold text-sky-300">Witness Statements</div>
                    {inc.witnessStatements.map((w) => (
                      <div key={w.id} className="text-slate-300">
                        <span className="font-semibold text-white">{w.witnessName}</span> ({w.role},{' '}
                        {w.reliability}): &ldquo;{w.statement}&rdquo;
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-semibold text-amber-300">Fictional Case Evidence</div>
                    {inc.evidenceRecords.map((ev) => (
                      <div key={ev.id} className="text-slate-300">
                        <span className="font-mono-tabular text-amber-200">[{ev.code}]</span>{' '}
                        <span className="font-semibold text-white">{ev.label}</span> ({ev.category}) —{' '}
                        {ev.summary}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-xs">
                  <span className="text-[11px] text-slate-400">
                    Consequence: {inc.storyConsequenceSummary}
                  </span>
                  <div className="flex items-center gap-2">
                    {inc.fineAmount > 0 && !inc.finePaid ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = payOutstandingFine(inc.id);
                          setActionNotice(res.message);
                        }}
                        className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                      >
                        Pay Citation (${inc.fineAmount})
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono-tabular text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {inc.fineAmount > 0 ? `Fine Paid ($${inc.fineAmount})` : 'No Fine Assessed'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: COURTS, HEARINGS, FINES & COMMUNITY SERVICE */}
      {subTab === 'courts' && (
        <div className="mt-4 space-y-4">
          {/* Active Hearing Decision Panel */}
          <div className="p-4 rounded-xl bg-slate-950 border border-sky-500/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono-tabular text-sky-400 uppercase">
                  MUNICIPAL & HIGH COURT DOCKET
                </div>
                <h3 className="font-display font-bold text-base text-white">
                  Attend Hearing, Contest Citation or Request Community Service
                </h3>
              </div>
              <span className="text-xs font-mono-tabular text-amber-300">
                Pending Fines: ${law.outstandingFines.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                data-testid="law-hearing-restitution-btn"
                onClick={() => {
                  const res = attendCourtHearing('restitution_settlement');
                  setActionNotice(res.message);
                }}
                className="p-3 rounded-lg bg-slate-900 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-400 text-left cursor-pointer"
              >
                <div className="font-display font-bold text-xs text-sky-300">
                  1. Negotiated Restitution (-25%)
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Settle open fines with a 25% prompt-compliance discount and restore status.
                </div>
              </button>
              <button
                type="button"
                data-testid="law-hearing-defense-btn"
                onClick={() => {
                  const res = attendCourtHearing('civic_defense');
                  setActionNotice(res.message);
                }}
                className="p-3 rounded-lg bg-slate-900 hover:bg-violet-500/20 border border-slate-700 hover:border-violet-400 text-left cursor-pointer"
              >
                <div className="font-display font-bold text-xs text-violet-300">
                  2. Evidentiary & Witness Defense
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Present witness records & community standing ({law.communityTrust}%) for dismissal or reduction.
                </div>
              </button>
              <button
                type="button"
                data-testid="law-hearing-community-btn"
                onClick={() => {
                  const res = attendCourtHearing('community_order');
                  setActionNotice(res.message);
                }}
                className="p-3 rounded-lg bg-slate-900 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-400 text-left cursor-pointer"
              >
                <div className="font-display font-bold text-xs text-emerald-300">
                  3. Restorative Community Service
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Convert citations into civic restoration duty and boost Inspector Adrian trust.
                </div>
              </button>
            </div>
          </div>

          {/* 3 Island Courthouses */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ISLAND_COURTHOUSES.map((court) => (
              <div
                key={court.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono-tabular text-amber-400 uppercase flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {court.district}
                  </div>
                  <h4 className="font-display font-bold text-sm text-white">{court.name}</h4>
                  <div className="text-[11px] text-slate-400">
                    Presiding: <span className="text-slate-200">{court.presidingOfficial}</span>
                  </div>
                  <ul className="text-[11px] text-slate-300 space-y-0.5 pt-1">
                    {court.services.map((svc) => (
                      <li key={svc}>• {svc}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    data-testid={`law-book-court-${court.id}`}
                    onClick={() => {
                      scheduleLegalAppointment(court.id, 'Civic Legal Review & Docket Filing');
                      setActionNotice(`Scheduled appointment at ${court.name}.`);
                    }}
                    className="flex-1 py-1.5 px-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-display font-bold text-[11px] cursor-pointer"
                  >
                    Book Appointment
                  </button>
                  <button
                    type="button"
                    onClick={() => fastTravelTo(court.coordinates.x, court.coordinates.z, true)}
                    className="py-1.5 px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold text-[11px] cursor-pointer"
                  >
                    Travel
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Appointments & Community Service Shift */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-display font-bold text-sky-300 uppercase">
                Scheduled Legal Appointments ({law.courtAppointments.length})
              </div>
              {law.courtAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-white">{appt.courtName}</div>
                    <div className="text-[11px] text-slate-400">
                      {appt.purpose} · {appt.scheduledSlotLabel}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold ${
                      appt.status === 'Completed'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {appt.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/35 space-y-2.5">
              <div className="text-xs font-display font-bold text-emerald-300 uppercase">
                Civic Community Service Program
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Assist Bayview Botanical Park maintenance, coastal trail cleanups, or transit safety
                stewardship to earn a +$150 civic stipend, clear minor citations, and raise Community Trust.
              </p>
              <button
                type="button"
                data-testid="law-complete-service-shift-btn"
                onClick={() => {
                  completeCommunityServiceShift();
                  setActionNotice('Completed Community Service shift (+$150 Civic Service ledger entry).');
                }}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-xs cursor-pointer"
              >
                Complete Community Service Shift (+$150 & Clear Minor Citation)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: POLICE NPC SIMULATION & DIALOGUE */}
      {subTab === 'officers' && (
        <div className="mt-4 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-sky-500/45 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono-tabular text-sky-400 uppercase">
                  {selectedOfficer.badgeNumber} · {selectedOfficer.rank}
                </div>
                <h3 className="font-display font-bold text-base text-white">
                  {selectedOfficer.name} — {selectedOfficer.stationName}
                </h3>
              </div>
              <button
                type="button"
                data-testid="law-speak-officer-btn"
                onClick={() => {
                  speakWithPoliceOfficer(selectedOfficer.id);
                  setActionNotice(`Spoke with ${selectedOfficer.name} (${selectedOfficer.badgeNumber}).`);
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Speak with Officer
              </button>
            </div>
            <p className="text-xs text-sky-100 bg-slate-900 border border-slate-800 rounded-lg p-2.5 italic">
              &ldquo;{officerDialogue}&rdquo;
            </p>
            <div className="text-[11px] text-slate-400">
              Personality: {selectedOfficer.personality} · Home: {selectedOfficer.homeLocation} · Vehicle:{' '}
              {selectedOfficer.patrolVehicleName}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {POLICE_OFFICER_NPCS.map((officer) => {
              const slot = getActiveOfficerScheduleSlot(officer, timeOfDay);
              const dist = Math.round(
                Math.hypot(officer.stationCoords.x - playerPos.x, officer.stationCoords.z - playerPos.z)
              );
              const lodTier = getOfficerSimulationTier(dist);
              const isSelected = officer.id === selectedOfficer.id;

              return (
                <div
                  key={officer.id}
                  data-testid={`law-officer-card-${officer.id}`}
                  className={`p-3 rounded-xl border space-y-1.5 ${
                    isSelected
                      ? 'bg-sky-950/35 border-sky-400/70'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono-tabular text-sky-400">
                        {officer.badgeNumber} · {officer.rank}
                      </div>
                      <div className="font-display font-bold text-sm text-white">
                        {officer.name}
                      </div>
                      <div className="text-[11px] text-slate-400">{officer.occupation}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono-tabular text-slate-300">
                      {dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${dist} m`} · {lodTier}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    Schedule Now: {slot.activity} ({slot.locationName})
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOfficerId(officer.id);
                        speakWithPoliceOfficer(officer.id);
                      }}
                      className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[11px] font-display font-bold text-sky-200 cursor-pointer"
                    >
                      Select & Talk
                    </button>
                    <button
                      type="button"
                      onClick={() => fastTravelTo(officer.stationCoords.x, officer.stationCoords.z, true)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-display font-bold text-slate-200 cursor-pointer"
                    >
                      Visit Station
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: EMERGENCY SERVICES & SIGNAL DISPATCH */}
      {subTab === 'emergency' && (
        <div className="mt-4 space-y-4">
          <div className="p-4 rounded-xl bg-slate-950 border border-rose-500/35 space-y-3">
            <div className="text-xs font-display font-bold text-rose-300 uppercase flex items-center gap-1.5">
              <Radio className="w-4 h-4" />
              Island Emergency Dispatch Console (Traffic Signal Preemption Enabled)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                data-testid="law-dispatch-police-btn"
                onClick={() => {
                  dispatchEmergencyResponse('police');
                  setActionNotice('Dispatched Police Patrol Unit along Ocean Drive corridor.');
                }}
                className="p-3 rounded-lg bg-sky-950/60 hover:bg-sky-900/70 border border-sky-500/50 text-left cursor-pointer"
              >
                <div className="font-display font-bold text-xs text-sky-300 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  Dispatch Police Cruiser
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Routes VBPD Patrol Unit with beacon preemption & road incident support.
                </div>
              </button>
              <button
                type="button"
                data-testid="law-dispatch-ambulance-btn"
                onClick={() => {
                  dispatchEmergencyResponse('ambulance');
                  setActionNotice('Dispatched Medic-12 EMS Ambulance from Vice Bay General Hospital.');
                }}
                className="p-3 rounded-lg bg-rose-950/55 hover:bg-rose-900/65 border border-rose-500/50 text-left cursor-pointer"
              >
                <div className="font-display font-bold text-xs text-rose-300 flex items-center gap-1.5">
                  <Ambulance className="w-4 h-4" />
                  Dispatch EMS Ambulance
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Deploys Medic-12 Ambulance with automatic signal corridor yielding.
                </div>
              </button>
              <button
                type="button"
                data-testid="law-dispatch-fire-btn"
                onClick={() => {
                  dispatchEmergencyResponse('fire_engine');
                  setActionNotice('Dispatched Fire Station #1 Heavy Pumper Engine-1.');
                }}
                className="p-3 rounded-lg bg-amber-950/55 hover:bg-amber-900/65 border border-amber-500/50 text-left cursor-pointer"
              >
                <div className="font-display font-bold text-xs text-amber-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  Dispatch Fire Engine
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  Deploys Heavy Pumper Engine-1 from Vice Bay Fire Station #1.
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-display font-bold text-sky-300 uppercase">
                Active Emergency Fleet Status
              </div>
              {law.dispatchUnits.map((u) => (
                <div
                  key={u.id}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-white">{u.callsign}</div>
                    <div className="text-[11px] text-slate-400">
                      {u.departmentOrStation} · {u.assignedLocation}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold uppercase ${
                      u.status === 'Dispatched'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-display font-bold text-amber-300 uppercase">
                Island Emergency Stations & Dispatch Centers ({EMERGENCY_SERVICE_STATIONS.length})
              </div>
              {EMERGENCY_SERVICE_STATIONS.map((st) => (
                <div
                  key={st.id}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{st.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {st.serviceCategory} · {st.assignedUnits.join(', ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => fastTravelTo(st.coordinates.x, st.coordinates.z, true)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-display font-bold text-slate-200 cursor-pointer shrink-0"
                  >
                    Visit
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
