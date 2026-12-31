import assert from 'node:assert/strict';
import test from 'node:test';
import { EducationCampusPhase111 } from './educationCampusPhase111';
import { GovernmentCivicPhase112 } from './governmentCivicPhase112';
import { EmergencyServicesPhase113 } from './emergencyServicesPhase113';
import { EnergyPowerGridPhase114 } from './energyPowerGridPhase114';
import { WaterWasteSanitationPhase115 } from './waterWasteSanitationPhase115';
import { WorldEcosystemPhase111To115 } from './worldEcosystemPhase111To115';

test('Phase 111: institutions, scholarship enrollment, duplicate guard, exam graduation & activities', () => {
  const edu = new EducationCampusPhase111();
  const audit = edu.getAuditSummary();
  assert.equal(audit.institutionCount, 8);
  assert.equal(audit.enterableCount, 8);
  assert.ok(edu.getCampusNpcs().length >= 8);

  const enr = edu.enrollInProgram('edu_vb_university', 'Phoenix Carter', 'Civil Engineering', 1000, 1, true);
  assert.equal(enr.ok, true);
  assert.ok(enr.enrollment!.scholarshipApplied > 0);
  // Duplicate blocked
  assert.equal(edu.enrollInProgram('edu_vb_university', 'phoenix carter', 'civil engineering', 1000, 1).ok, false);

  assert.equal(edu.advanceEnrollment(enr.enrollment!.enrollmentId).status, 'exam_scheduled');
  assert.equal(edu.advanceEnrollment(enr.enrollment!.enrollmentId).status, 'completed');

  const ev = edu.hostActivity('edu_mv_engineering', 'science_exhibition', 1);
  assert.equal(ev.ok, true);
  assert.ok(ev.event!.participants >= 12);
});

test('Phase 112: civic offices, service requests, 5-stage complaint workflow & urban planning', () => {
  const gov = new GovernmentCivicPhase112();
  assert.ok(gov.getOffices().length >= 7);

  const req = gov.submitServiceRequest('gov_vb_service_centre', 'public_certificate', 'Phoenix Carter', 'Residency certificate', 500, 1);
  assert.equal(req.ok, true);
  assert.equal(req.fee, 25);

  const cmp = gov.submitComplaint('damaged_road', 'Ocean Drive', 'Pothole near crosswalk', 1);
  assert.equal(cmp.stage, 'submitted');
  assert.equal(gov.advanceComplaint(cmp.complaintId).stage, 'categorised');
  assert.equal(gov.advanceComplaint(cmp.complaintId).stage, 'assigned');
  assert.equal(gov.advanceComplaint(cmp.complaintId).stage, 'investigating');
  assert.equal(gov.advanceComplaint(cmp.complaintId).stage, 'resolved');
  assert.equal(gov.advanceComplaint(cmp.complaintId).ok, false);

  assert.equal(gov.approveProposal('PLN-001').ok, true);
  assert.equal(gov.approveProposal('PLN-001').ok, true);
});

test('Phase 113: emergency stations, unified dispatch, vehicle release & resolution', () => {
  const em = new EmergencyServicesPhase113();
  const hqBefore = em.getStations().find((s) => s.id === 'em_vb_fire_hq')!.vehiclesAvailable;

  const inc = em.createIncident('fire_alert', 'Harbor Row', 'Simulated smoke sensor alert', 1, 'urgent');
  assert.equal(inc.ok, true);
  assert.equal(em.getStations().find((s) => s.id === 'em_vb_fire_hq')!.vehiclesAvailable, hqBefore - 1);

  assert.equal(em.advanceIncident(inc.incident!.incidentId).status, 'en_route');
  assert.equal(em.advanceIncident(inc.incident!.incidentId).status, 'on_scene');
  assert.equal(em.advanceIncident(inc.incident!.incidentId).status, 'resolved');
  assert.equal(em.getStations().find((s) => s.id === 'em_vb_fire_hq')!.vehiclesAvailable, hqBefore);
});

test('Phase 114: power generation, dynamic solar/weather demand, rooftop solar & outage restoration', () => {
  const pwr = new EnergyPowerGridPhase114();
  const dayClear = pwr.computeLiveGridMetrics({ hour: 13, weather: 'clear', season: 'summer' });
  const nightClear = pwr.computeLiveGridMetrics({ hour: 23, weather: 'clear', season: 'summer' });
  assert.ok(dayClear.renewableOutputMw > nightClear.renewableOutputMw);

  const solar = pwr.installRooftopSolar(10);
  assert.equal(solar.rooftopSolarMw, 38);

  const out = pwr.reportOutage('Harbor Substation', 'weather_disruption', 1);
  assert.equal(pwr.computeLiveGridMetrics().activeOutages, 1);
  assert.equal(pwr.advanceOutage(out.outageId).stage, 'inspecting');
  assert.equal(pwr.advanceOutage(out.outageId).stage, 'restoring');
  assert.equal(pwr.advanceOutage(out.outageId).stage, 'restored');
  assert.equal(pwr.computeLiveGridMetrics().activeOutages, 0);
});

test('Phase 115: water supply, storm drainage response, waste routes & recycling batch', () => {
  const wtr = new WaterWasteSanitationPhase115();
  const clearDrain = wtr.computeLiveDrainageAndWater('clear');
  const stormDrain = wtr.computeLiveDrainageAndWater('storm');
  assert.ok(stormDrain.drainageLoadPct > clearDrain.drainageLoadPct);

  const route = wtr.dispatchWasteRoute('Harbor Sweep', 'Garbage Truck GT-09', 1);
  assert.equal(route.status, 'collecting');

  const cyc = wtr.runRecyclingCycle(20);
  assert.equal(cyc.recycled, 12);
  assert.equal(cyc.compost, 5);

  const alert = wtr.raiseSanitationAlert('drainage_alert', 'Ocean Drive', 1);
  assert.equal(wtr.resolveSanitationAlert(alert.alertId).ok, true);
});

test('Unified Phases 111–115 coordinator: idempotent day step, audit guard & snapshot roundtrip', () => {
  const eco = new WorldEcosystemPhase111To115();
  const s1 = eco.stepCivicDay(1, { season: 'summer', weather: 'rain' });
  assert.equal(s1.settled, true);
  assert.ok(s1.educationRevenue > 0);
  assert.ok(s1.municipalRevenue > 0);
  assert.ok(s1.recycledTons > 0);

  // Idempotent duplicate day step
  assert.equal(eco.stepCivicDay(1).settled, false);

  const audit = eco.getPhase111To115Audit();
  assert.deepEqual(audit.phasesImplemented, [111, 112, 113, 114, 115]);
  assert.equal(audit.phase116Started, false);

  const snap = eco.exportSnapshot();
  const restored = new WorldEcosystemPhase111To115();
  assert.equal(restored.importSnapshot(snap), true);
  assert.equal(restored.getCurrentDay(), 1);
  assert.equal(restored.importSnapshot({ version: 999 }), false);
  assert.equal(restored.importSnapshot(null), false);
});
