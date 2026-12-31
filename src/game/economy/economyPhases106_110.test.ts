import assert from 'node:assert/strict';
import test from 'node:test';
import { RetailConsumerPhase106 } from './retailConsumerPhase106';
import { WholesaleLogisticsPhase107 } from './wholesaleLogisticsPhase107';
import { AgricultureFarmingPhase108 } from './agricultureFarmingPhase108';
import { HospitalityTourismPhase109 } from './hospitalityTourismPhase109';
import { HealthcarePublicPhase110 } from './healthcarePublicPhase110';
import { WorldEcosystemPhase106To110 } from './worldEcosystemPhase106To110';

test('Phase 106: retail stores, basket checkout, stock deduction, duplicate guard, returns & restocking', () => {
  const retail = new RetailConsumerPhase106();
  const audit = retail.getAuditSummary();
  assert.ok(audit.storeCount >= 8);
  assert.ok(audit.mallCount >= 2);
  assert.ok(audit.enterableStoreCount >= 6);

  const watchBefore = retail.getProducts().find((p) => p.id === 'prod_mall_watch')!;
  assert.equal(retail.addToBasket('prod_mall_watch', 2).ok, true);
  assert.equal(retail.getBasketSummary().itemCount, 2);

  const checkout = retail.checkoutBasket(10000, 'bank_card', 1, 'tx_unique_106');
  assert.equal(checkout.ok, true);
  assert.ok(checkout.receipt !== null);
  assert.equal(retail.getProducts().find((p) => p.id === 'prod_mall_watch')!.stock, watchBefore.stock - 2);

  // Duplicate transaction guard
  retail.addToBasket('prod_mall_watch', 1);
  assert.equal(retail.checkoutBasket(10000, 'bank_card', 1, 'tx_unique_106').ok, false);
  retail.clearBasket();

  // Eligible return restores stock
  const ret = retail.returnProduct(checkout.receipt!.receiptId, 'prod_mall_watch');
  assert.equal(ret.ok, true);
  assert.equal(retail.getProducts().find((p) => p.id === 'prod_mall_watch')!.stock, watchBefore.stock);
  // Duplicate return rejected
  assert.equal(retail.returnProduct(checkout.receipt!.receiptId, 'prod_mall_watch').ok, false);

  // Non-returnable perishable rejected
  retail.addToBasket('prod_bread_artisan', 1);
  const breadTx = retail.checkoutBasket(100, 'cash', 1, 'tx_bread_106');
  assert.equal(breadTx.ok, true);
  assert.equal(retail.returnProduct(breadTx.receipt!.receiptId, 'prod_bread_artisan').ok, false);

  // Dynamic NPC day step & wholesale restock
  const dayRes = retail.stepRetailDay(1, { inflationRateAnnual: 0.04, consumerDemandIndex: 1.1, season: 'winter' });
  assert.equal(dayRes.settled, true);
  assert.ok(dayRes.totalNpcRevenue > 0);
  assert.equal(retail.isSeasonalSaleActive(), true);
  assert.ok(retail.receiveWholesaleRestock('ret_coral_supermarket', 12) > 0);
});

test('Phase 107: wholesale markets, warehouse transfers, shipment dispatch & delivery without duplication', () => {
  const log = new WholesaleLogisticsPhase107();
  const coldBefore = log.getWarehouses().find((w) => w.id === 'wh_pr_cold_a')!.inventoryByCategory.food;
  const vbBefore = log.getWarehouses().find((w) => w.id === 'wh_vb_general')!.inventoryByCategory.food;

  const transfer = log.transferBetweenWarehouses('wh_pr_cold_a', 'wh_vb_general', 'food', 20);
  assert.equal(transfer.ok, true);
  assert.equal(transfer.moved, 20);
  assert.equal(log.getWarehouses().find((w) => w.id === 'wh_pr_cold_a')!.inventoryByCategory.food, coldBefore - 20);
  assert.equal(log.getWarehouses().find((w) => w.id === 'wh_vb_general')!.inventoryByCategory.food, vbBefore + 20);

  const bulk = log.purchaseBulkFromMarket('whm_food_vice', 15, 'wh_vb_general', 5000);
  assert.equal(bulk.ok, true);
  assert.equal(bulk.moved, 15);

  const disp = log.dispatchShipment({
    fromWarehouseId: 'wh_vb_general',
    toNodeId: 'ret_coral_supermarket',
    toLabel: 'Coral Fresh Supermarket',
    destinationType: 'retail',
    category: 'food',
    quantity: 12,
    transportMode: 'highway',
  });
  assert.equal(disp.ok, true);

  const step1 = log.stepLogisticsDay(1, 'clear', 0.03);
  assert.equal(step1.settled, true);
  assert.ok(step1.deliveredShipments.length >= 1);
  // Idempotent duplicate day step returns empty
  const step1Dup = log.stepLogisticsDay(1, 'clear', 0.03);
  assert.equal(step1Dup.settled, false);
});

test('Phase 108: crop growth stages, irrigation, duplicate-harvest guard, livestock & food processing', () => {
  const agri = new AgricultureFarmingPhase108();
  const audit = agri.getAuditSummary();
  assert.equal(audit.fieldCount, 6);
  assert.equal(audit.livestockSpeciesCount, 5);
  assert.equal(audit.equipmentCount, 5);
  assert.equal(audit.processingPlantCount, 4);

  // Ready field harvests once, duplicate harvest same day blocked
  const h1 = agri.harvestField('fld_gf_maize', 1);
  assert.equal(h1.ok, true);
  assert.ok(h1.harvestedUnits > 0);
  assert.equal(agri.harvestField('fld_gf_maize', 1).ok, false);

  const step = agri.stepAgricultureDay(1, { season: 'summer', weather: 'rain' });
  assert.equal(step.settled, true);
  assert.ok(step.foodUnitsProcessed > 0);
  assert.ok(step.agriUnitsToWarehouse > 0);

  // Equipment service restores 100%
  assert.equal(agri.serviceEquipment('eq_tractor_1').conditionPct, 100);
});

test('Phase 109: ingredient-gated restaurant ordering, order queue & hotel reservation lifecycle', () => {
  const hosp = new HospitalityTourismPhase109();
  const restBefore = hosp.getRestaurants().find((r) => r.id === 'rest_seaside_bistro')!.ingredientStock;
  const order = hosp.placeFoodOrder('dish_croissant', 'dine_in', 500, 1);
  assert.equal(order.ok, true);
  assert.equal(hosp.getRestaurants().find((r) => r.id === 'rest_seaside_bistro')!.ingredientStock, restBefore - 2);
  assert.equal(hosp.advanceOrderStatus(order.order!.orderId).status, 'baking');

  const roomsBefore = hosp.getHotels().find((h) => h.id === 'htl_grand_vice_bay')!.availableRooms;
  const res = hosp.bookHotelRoom('htl_grand_vice_bay', 2, 'Phoenix Carter', 5000, 1);
  assert.equal(res.ok, true);
  assert.equal(hosp.getHotels().find((h) => h.id === 'htl_grand_vice_bay')!.availableRooms, roomsBefore - 1);
  // Duplicate active booking prevented
  assert.equal(hosp.bookHotelRoom('htl_grand_vice_bay', 1, 'Phoenix Carter', 5000, 1).ok, false);
  assert.equal(hosp.checkInReservation(res.reservation!.reservationId).ok, true);
  assert.equal(hosp.checkOutReservation(res.reservation!.reservationId).ok, true);
  assert.equal(hosp.getHotels().find((h) => h.id === 'htl_grand_vice_bay')!.availableRooms, roomsBefore);
});

test('Phase 110: appointments, bed admission/discharge, duplicate guard & ambulance dispatch', () => {
  const health = new HealthcarePublicPhase110();
  const bedsBefore = health.getFacilities().find((f) => f.id === 'hlth_vb_central_hospital')!.availableBeds;

  const apt = health.scheduleAppointment('hlth_vb_central_hospital', 'cardiology', 'Phoenix Carter', 1000, 1);
  assert.equal(apt.ok, true);
  // Duplicate booking blocked
  assert.equal(health.scheduleAppointment('hlth_vb_central_hospital', 'cardiology', 'Phoenix Carter', 1000, 1).ok, false);

  assert.equal(health.admitAppointment(apt.appointment!.appointmentId).ok, true);
  assert.equal(health.getFacilities().find((f) => f.id === 'hlth_vb_central_hospital')!.availableBeds, bedsBefore - 1);
  assert.equal(health.dischargeAppointment(apt.appointment!.appointmentId).ok, true);
  assert.equal(health.getFacilities().find((f) => f.id === 'hlth_vb_central_hospital')!.availableBeds, bedsBefore);

  const disp = health.dispatchAmbulance('hlth_vb_central_hospital', 'Ocean Drive', 1);
  assert.equal(disp.status, 'dispatched');
  assert.equal(health.stepHealthcareDay(1).settled, true);
  assert.equal(health.getDispatches()[0].status, 'returned_hospital');
});

test('Unified Phases 106–110 coordinator: full supply chain, persistence roundtrip & no Phase 111', () => {
  const eco = new WorldEcosystemPhase106To110();
  const s1 = eco.stepEcosystemDay(1, { season: 'summer', weather: 'clear' });
  assert.equal(s1.settled, true);
  assert.ok(s1.deliveredShipments >= 1);
  assert.ok(s1.agriUnitsRouted > 0);
  assert.ok(s1.retailNpcRevenue > 0);
  assert.ok(s1.hospitalityRevenue > 0);
  assert.ok(s1.healthcareRevenue > 0);

  // Idempotent duplicate day step
  assert.equal(eco.stepEcosystemDay(1).settled, false);

  const audit = eco.getPhase106To110Audit();
  assert.deepEqual(audit.phasesImplemented, [106, 107, 108, 109, 110]);
  assert.equal(audit.phase111Started, false);

  // Snapshot roundtrip & malformed guard
  const snap = eco.exportSnapshot();
  const restored = new WorldEcosystemPhase106To110();
  assert.equal(restored.importSnapshot(snap), true);
  assert.equal(restored.getCurrentDay(), 1);
  assert.equal(restored.importSnapshot({ version: 999 }), false);
  assert.equal(restored.importSnapshot(null), false);
});

test('Phase 110 UI support: patient registration, doctors, time slots, consult, cancel refund & snapshot compat', () => {
  const health = new HealthcarePublicPhase110();

  // Default seeded patient exists
  const initialPatients = health.getRegisteredPatients();
  assert.equal(initialPatients.length, 1);
  assert.equal(initialPatients[0].patientId, 'PAT-0001');

  // Validation rejects short name / emergency contact
  assert.equal(
    health.registerPatient({
      fullName: 'A',
      ageGroup: 'Adult (18–64)',
      bloodGroup: 'A+',
      insuranceType: 'public',
      emergencyContact: 'Celeste Morgan',
      registeredFacilityId: 'hlth_vb_central_hospital',
      day: 1,
    }).ok,
    false
  );
  assert.equal(
    health.registerPatient({
      fullName: 'Celeste Morgan',
      ageGroup: 'Adult (18–64)',
      bloodGroup: 'A+',
      insuranceType: 'private',
      emergencyContact: ' ',
      registeredFacilityId: 'hlth_vb_central_hospital',
      day: 1,
    }).ok,
    false
  );

  // Register new patient creates PAT-0002
  const reg = health.registerPatient({
    fullName: 'Celeste Morgan',
    ageGroup: 'Adult (18–64)',
    bloodGroup: 'A+',
    insuranceType: 'private',
    emergencyContact: 'Phoenix Carter',
    contactNote: 'Coastal resident',
    registeredFacilityId: 'hlth_vb_central_hospital',
    day: 1,
  });
  assert.equal(reg.ok, true);
  assert.equal(reg.patient?.patientId, 'PAT-0002');
  assert.equal(health.getRegisteredPatients().length, 2);

  // Re-registering same name (case-insensitive) updates existing record instead of duplicating
  const upd = health.registerPatient({
    fullName: 'celeste morgan',
    ageGroup: 'Senior (65+)',
    bloodGroup: 'AB+',
    insuranceType: 'public',
    emergencyContact: 'Phoenix Carter',
    registeredFacilityId: 'hlth_mv_community',
    day: 2,
  });
  assert.equal(upd.ok, true);
  assert.equal(upd.patient?.patientId, 'PAT-0002');
  assert.equal(upd.patient?.bloodGroup, 'AB+');
  assert.equal(health.getRegisteredPatients().length, 2);

  // Clinician roster respects facility department
  const cardioDocs = health.getFacilityDoctors('hlth_vb_central_hospital', 'cardiology');
  assert.ok(cardioDocs.includes('Dr. Samuel Hayes'));
  const pharmacyDocs = health.getFacilityDoctors('hlth_vb_pharmacy', 'pharmacy');
  assert.ok(pharmacyDocs.some((d) => d.startsWith('Pharm.')));

  // Schedule with timeSlot, visitReason, doctorName & verify stock/revenue deduction
  const facBefore = health.getFacilities().find((f) => f.id === 'hlth_vb_central_hospital')!;
  const booked = health.scheduleAppointment(
    'hlth_vb_central_hospital',
    'cardiology',
    'Celeste Morgan',
    500,
    1,
    { timeSlot: '10:30 AM', visitReason: 'Wellness Screening', doctorName: cardioDocs[0] }
  );
  assert.equal(booked.ok, true);
  assert.equal(booked.fee, 45);
  assert.equal(booked.appointment?.timeSlot, '10:30 AM');
  assert.equal(booked.appointment?.visitReason, 'Wellness Screening');
  assert.equal(booked.appointment?.doctorName, cardioDocs[0]);

  const facAfterBook = health.getFacilities().find((f) => f.id === 'hlth_vb_central_hospital')!;
  assert.equal(facAfterBook.medicalSupplyStock, facBefore.medicalSupplyStock - 2);
  assert.equal(facAfterBook.revenueTotal, facBefore.revenueTotal + 45);

  // Case-insensitive duplicate active booking rejected
  assert.equal(
    health.scheduleAppointment('hlth_vb_central_hospital', 'cardiology', 'celeste morgan', 500, 1).ok,
    false
  );

  // Cancel scheduled appointment refunds fee & restores stock
  const cancelRes = health.cancelAppointment(booked.appointment!.appointmentId);
  assert.equal(cancelRes.ok, true);
  assert.equal(cancelRes.refundFee, 45);
  const facAfterCancel = health.getFacilities().find((f) => f.id === 'hlth_vb_central_hospital')!;
  assert.equal(facAfterCancel.medicalSupplyStock, facBefore.medicalSupplyStock);
  assert.equal(facAfterCancel.revenueTotal, facBefore.revenueTotal);

  // Re-book and start consultation (cancel blocked once in_consultation)
  const booked2 = health.scheduleAppointment('hlth_vb_central_hospital', 'general_medicine', 'Celeste Morgan', 500, 1);
  assert.equal(booked2.ok, true);
  assert.equal(health.startConsultation(booked2.appointment!.appointmentId).ok, true);
  assert.equal(
    health.getAppointments().find((a) => a.appointmentId === booked2.appointment!.appointmentId)?.status,
    'in_consultation'
  );
  assert.equal(health.cancelAppointment(booked2.appointment!.appointmentId).ok, false);

  // Snapshot roundtrip preserves patients & handles older snapshots without patients field
  const snap = health.exportSnapshot();
  assert.equal(snap.patients?.length, 2);
  const restored = new HealthcarePublicPhase110();
  assert.equal(restored.importSnapshot(snap), true);
  assert.equal(restored.getRegisteredPatients().length, 2);
  assert.equal(restored.getRegisteredPatients()[0].fullName, 'Celeste Morgan');

  const legacySnap = { ...snap };
  delete legacySnap.patients;
  delete legacySnap.patientSeq;
  const legacyRestored = new HealthcarePublicPhase110();
  assert.equal(legacyRestored.importSnapshot(legacySnap), true);
  assert.equal(legacyRestored.getRegisteredPatients().length, 1);
});

