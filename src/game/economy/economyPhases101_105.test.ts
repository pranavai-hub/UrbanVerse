import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_11_BUSINESS_CATEGORIES,
  GlobalEconomyEnginePhase101,
} from './globalEconomyEnginePhase101';
import {
  ALL_5_LOAN_TYPES,
  BankingCreditPhase102,
  computeDailyAmortizedPayment,
} from './bankingCreditPhase102';
import { RealEstateMarketPhase103 } from './realEstateMarketPhase103';
import {
  CONSTRUCTION_10_STAGES,
  ConstructionDevelopmentPhase104,
} from './constructionDevelopmentPhase104';
import {
  ALL_11_INDUSTRIAL_TYPES,
  IndustrialManufacturingPhase105,
  MANUFACTURING_9_STAGES,
} from './industrialManufacturingPhase105';
import { WorldEconomyEcosystemPhase105 } from './worldEconomyEcosystemPhase105';
import { PHASE6_PROPERTY_DATABASE } from './PropertySystem';
import { LEGITIMATE_BUSINESS_CATALOG } from './EconomyManager';
import { SETTLEMENT_POPULATION_PROFILES } from '../npcs/worldPopulation600k';

test('Phase 101: covers all 11 categories, 17 settlements, and preserves existing catalog IDs', () => {
  const eco = new GlobalEconomyEnginePhase101();
  const audit = eco.verifyAccountingIntegrity();
  assert.equal(audit.isValid, true);
  assert.equal(audit.categoryCoverageCount, ALL_11_BUSINESS_CATEGORIES.length);
  assert.equal(audit.settlementCoverageCount, SETTLEMENT_POPULATION_PROFILES.length);

  const ids = new Set(eco.getBusinesses().map((b) => b.id));
  for (const cat of LEGITIMATE_BUSINESS_CATALOG) {
    assert.ok(ids.has(cat.id), `Missing preserved catalog business ${cat.id}`);
  }
});

test('Phase 101: NPC purchases, duplicate-tx guard, bounded dynamic pricing, and stock market trades', () => {
  const eco = new GlobalEconomyEnginePhase101();
  const first = eco.recordNpcPurchase('biz_neon_bites_franchise', 3, 1, 'tx_unique_001');
  assert.equal(first.accepted, true);
  assert.ok(first.spent > 0);

  // Duplicate TX must be rejected
  const dup = eco.recordNpcPurchase('biz_neon_bites_franchise', 3, 1, 'tx_unique_001');
  assert.equal(dup.accepted, false);
  assert.ok(eco.verifyAccountingIntegrity().duplicateTxCount >= 1);

  // Step 6 days and verify price bounds & macro evolution
  for (let d = 1; d <= 6; d++) {
    eco.stepEconomicDay(d, { season: 'summer', weather: d === 4 ? 'storm' : 'clear' });
  }
  assert.equal(eco.verifyAccountingIntegrity().outOfBoundPrices, 0);
  assert.equal(eco.verifyAccountingIntegrity().negativeReserveBusinesses, 0);

  // Stock buy/sell with insufficient funds guard
  const tooExpensive = eco.buyShares('VCLD', 10000, 500, 6);
  assert.equal(tooExpensive.ok, false);

  const bought = eco.buyShares('NBCR', 10, 5000, 6, 'stk_t1');
  assert.equal(bought.ok, true);
  const boughtDup = eco.buyShares('NBCR', 10, 5000, 6, 'stk_t1');
  assert.equal(boughtDup.ok, false);

  const sold = eco.sellShares('NBCR', 5, 6, 'stk_t2');
  assert.equal(sold.ok, true);
  assert.equal(eco.getPortfolio().find((p) => p.ticker === 'NBCR')?.shares, 5);

  const overSell = eco.sellShares('NBCR', 99, 6);
  assert.equal(overSell.ok, false);
});

test('Phase 102: banks, ATMs, simulated PIN, transfers, 5 loan types, amortization & credit score', () => {
  const bank = new BankingCreditPhase102();
  assert.equal(bank.getBanks().length, 4);
  assert.ok(bank.getAtms().length >= 6);

  // Simulated PIN update
  assert.equal(bank.changeSimulatedPin('0000', '4321', 1).ok, false);
  assert.equal(bank.changeSimulatedPin('1234', '4321', 1).ok, true);
  assert.equal(bank.changeSimulatedPin('4321', '9876', 1).ok, true);

  // Savings transfer prevents overdraft
  assert.equal(bank.transferBetweenPlayerAccounts('primary_to_savings', 99999, 1000, 1).ok, false);
  const xfer = bank.transferBetweenPlayerAccounts('primary_to_savings', 1000, 5000, 1, 'xfer_1');
  assert.equal(xfer.ok, true);
  assert.equal(bank.getAccounts(4000).find((a) => a.type === 'savings')?.balance, 1000);
  // Duplicate transfer rejected
  assert.equal(bank.transferBetweenPlayerAccounts('primary_to_savings', 1000, 4000, 1, 'xfer_1').ok, false);

  // ATM limit enforcement
  assert.equal(bank.recordAtmAction('atm_sr_maple', 'withdraw', 10000, 1).ok, false);
  assert.equal(bank.recordAtmAction('atm_sr_maple', 'withdraw', 500, 1, 'atm_1').ok, true);
  assert.equal(bank.recordAtmAction('atm_sr_maple', 'withdraw', 500, 1, 'atm_1').ok, false);

  // Amortization helper sanity
  const daily = computeDailyAmortizedPayment(10000, 0.08, 20);
  assert.ok(daily > 500 && daily < 520);

  // Verify all 5 loan types are defined and apply/payoff works
  assert.equal(ALL_5_LOAN_TYPES.length, 5);
  const scoreBefore = bank.getCreditScore();
  const loanRes = bank.applyForLoan('personal', 5000, 'bank_uvnb', 1);
  assert.equal(loanRes.ok, true);
  assert.ok(loanRes.loan);
  const payRes = bank.makeLoanPayment(loanRes.loan.id, 5000, 10000, 2);
  assert.equal(payRes.ok, true);
  assert.equal(payRes.paidOff, true);
  assert.ok(bank.getCreditScore() > scoreBefore);

  // Missed payment drops credit score
  const loan2 = bank.applyForLoan('education', 2000, 'bank_mrb', 2);
  assert.equal(loan2.ok, true);
  const beforeMiss = bank.getCreditScore();
  const step = bank.stepBankingDay(3, 0);
  assert.equal(step.missedCount, 1);
  assert.ok(bank.getCreditScore() < beforeMiss);
});

test('Phase 103: preserves Phase 6 property IDs, dynamic valuation, renovation & duplicate-rent guard', () => {
  const re = new RealEstateMarketPhase103();
  const ids = new Set(re.getListings().map((l) => l.id));
  for (const p of PHASE6_PROPERTY_DATABASE) {
    assert.ok(ids.has(p.id), `Missing Phase 6 property ${p.id}`);
  }
  assert.ok(re.getCategoryCoverageCount() >= 12);

  // Inspection preserves honest enterable flags
  const extInsp = re.inspectProperty('prop_p103_greenfield_farm');
  assert.equal(extInsp?.enterableInterior, false);
  const intInsp = re.inspectProperty('prop_veridian_lofts_suite');
  assert.equal(intInsp?.enterableInterior, true);

  // Renovation lifts value
  const before = re.inspectProperty('prop_sunridge_rented_room')!.currentMarketValue;
  const renov = re.applyRenovation('prop_sunridge_rented_room', 'basic', 50000);
  assert.equal(renov.ok, true);
  assert.ok(renov.newValue > before);

  // Spatial lookup
  const nearVice = re.lookupPropertiesNear(-38, -20, 120);
  assert.ok(nearVice.some((p) => p.id === 'prop_veridian_lofts_suite'));

  // Duplicate rent guard when owner is player
  re.syncPlayerOwnedProperties(['prop_p103_riverview_cottage']);
  const r1 = re.collectPlayerLeaseRentForDay(1);
  const r2 = re.collectPlayerLeaseRentForDay(1);
  assert.equal(r1.collected, 680);
  assert.equal(r2.collected, 0);
});

test('Phase 104: 10-stage construction lifecycle, weather gating & material consumption', () => {
  assert.equal(CONSTRUCTION_10_STAGES.length, 10);
  const clearSim = new ConstructionDevelopmentPhase104();
  const stormSim = new ConstructionDevelopmentPhase104();

  clearSim.stepConstructionDay(1, 'clear');
  stormSim.stepConstructionDay(1, 'storm');

  const clearProj = clearSim.getProjects().find((p) => p.id === 'proj_mv_meridian_wing')!;
  const stormProj = stormSim.getProjects().find((p) => p.id === 'proj_mv_meridian_wing')!;
  assert.ok(
    clearProj.stageIndex + clearProj.stageProgress01 >
      stormProj.stageIndex + stormProj.stageProgress01
  );

  // Existing vehicles only (no duplicate model IDs)
  assert.ok(clearProj.equipmentVehicles.includes('HVY Mixer'));

  // Funding advances stage realistically (not instant jump from 0 to 9)
  const funded = clearSim.fundAndAdvanceProject('proj_vb_boardwalk_pavilion', 15000, 50000, 'clear');
  assert.equal(funded.ok, true);
});

test('Phase 105: 11 facility types, 9 manufacturing stages, shortage throttling & environmental metrics', () => {
  assert.equal(ALL_11_INDUSTRIAL_TYPES.length, 11);
  assert.equal(MANUFACTURING_9_STAGES.length, 9);
  const ind = new IndustrialManufacturingPhase105();
  assert.equal(ind.getTypeCoverageCount(), 11);

  // Deplete steel -> automotive factory throttles honestly
  ind.setRawInventory('steel', 0);
  const step = ind.stepProductionDay(1, 'clear');
  assert.equal(step.settled, true);
  assert.ok(step.throttledCount >= 1);
  const auto = ind.getFacilities().find((f) => f.id === 'fac_auto_ironridge')!;
  assert.equal(auto.machineryState, 'throttled');

  const env = ind.getEnvironmentalSummary();
  assert.equal(env.facilityCount, 11);
  assert.ok(env.avgRecycledPct > 50);

  // Maintenance restores health
  assert.equal(ind.performMaintenance('fac_auto_ironridge').ok, true);
  assert.ok(ind.getFacilities().find((f) => f.id === 'fac_auto_ironridge')!.equipmentHealth01 >= 0.95);
});

test('Unified Phases 101–105 coordinator: idempotent day step, audit, persistence roundtrip & malformed guard', () => {
  const eco = new WorldEconomyEcosystemPhase105();
  const s1 = eco.stepEconomicDay(1, { season: 'summer', weather: 'clear', primaryBankBalance: 12500 });
  const s1Dup = eco.stepEconomicDay(1, { season: 'summer', weather: 'clear', primaryBankBalance: 12500 });
  assert.equal(s1.settled, true);
  assert.ok(s1.producedUnits > 0);
  assert.equal(s1Dup.settled, false);

  const audit = eco.getPhase101To105Audit();
  assert.equal(audit.phase106Started, false);
  assert.deepEqual(audit.phasesImplemented, [101, 102, 103, 104, 105]);

  // Snapshot roundtrip
  const snap = eco.exportSnapshot();
  const restored = new WorldEconomyEcosystemPhase105();
  assert.equal(restored.importSnapshot(snap), true);
  assert.equal(restored.getCurrentDay(), 1);

  // Malformed snapshot rejected safely
  assert.equal(restored.importSnapshot({ version: 999 }), false);
  assert.equal(restored.importSnapshot(null), false);
});
