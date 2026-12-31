import assert from 'node:assert/strict';
import test from 'node:test';
import { TelecomConnectivityPhase116 } from './telecomConnectivityPhase116';
import { MediaBroadcastPhase117 } from './mediaBroadcastPhase117';
import { SportsEntertainmentPhase118 } from './sportsEntertainmentPhase118';
import { canSwitchCharacter119, buildContextInteractions119 } from './characterWheelPhase119';
import { PlayerInventoryPhase120 } from './playerInventoryPhase120';
import { WorldEcosystemPhase116To120 } from './worldEcosystemPhase116To120';

test('Phase 116: telecom coverage, ISP plan switch, messaging, calls & outage restoration', () => {
  const tel = new TelecomConnectivityPhase116();
  const clearSig = tel.computeSignalState('Vice Bay', 'clear');
  const stormSig = tel.computeSignalState('Frostpeak Mountains', 'storm');
  assert.ok(clearSig.signalPct > stormSig.signalPct);
  assert.equal(clearSig.generation, '5G');

  const sub = tel.subscribePlan('isp_metrofibre_home', 500);
  assert.equal(sub.ok, true);
  assert.equal(tel.getActivePlan().id, 'isp_metrofibre_home');

  const msg = tel.sendMessage('You', 'Outbound', 'Testing 5G network', '15:00');
  assert.ok(tel.getMessages().some((m) => m.id === msg.id));

  const out = tel.reportOutage('Harbor Tower', 'fibre_cut', 1);
  assert.equal(tel.advanceOutage(out.outageId).stage, 'crew_assigned');
  assert.equal(tel.advanceOutage(out.outageId).stage, 'restoring');
  assert.equal(tel.advanceOutage(out.outageId).stage, 'restored');
});

test('Phase 117: media studios, radio tuning, event-driven news publishing', () => {
  const media = new MediaBroadcastPhase117();
  assert.ok(media.getFacilities().length >= 5);
  assert.equal(media.setActiveRadio('rad_mv_biz').frequency, '101.2 FM');
  const art = media.publishArticle('sports', 'Stadium Talk AM', 'Match Result', 'Fixture finished cleanly.', 1);
  assert.equal(media.getArticles()[0].articleId, art.articleId);
  assert.equal(media.stepMediaDay(1, 'rain').settled, true);
});

test('Phase 118: sports venues, ticket booking, real match standings update', () => {
  const sports = new SportsEntertainmentPhase118();
  const before = sports.getStandings().find((t) => t.sport === 'cricket')!.played;
  const match = sports.simulateMatch('cricket', 1);
  assert.equal(sports.getStandings().find((t) => t.sport === 'cricket')!.played, before + 1);
  assert.ok(match.scoreLabel.length > 0);

  const tkt = sports.purchaseTicket('ven_vb_cricket', 'Derby Night', 500, 1);
  assert.equal(tkt.ok, true);
  assert.equal(sports.getTickets().length, 1);
});

test('Phase 119: character switch compatibility guards & context wheel actions', () => {
  assert.equal(canSwitchCharacter119({ targetChar: 'celeste', currentChar: 'phoenix' }).ok, true);
  assert.equal(canSwitchCharacter119({ targetChar: 'phoenix', currentChar: 'phoenix' }).ok, false);
  assert.equal(canSwitchCharacter119({ targetChar: 'celeste', currentChar: 'phoenix', isBusted: true }).ok, false);
  assert.equal(canSwitchCharacter119({ targetChar: 'celeste', currentChar: 'phoenix', missionLockedChar: 'phoenix' }).ok, false);

  const ctx = buildContextInteractions119({
    inVehicle: true,
    nearbyShopName: null,
    interactionPrompt: null,
    insideBuildingName: null,
  });
  assert.equal(ctx.find((a) => a.id === 'enter_exit')?.label, 'Exit Vehicle');
});

test('Phase 120: inventory consumables, equip/unequip, repair, storage transfer & shop sync', () => {
  const inv = new PlayerInventoryPhase120();
  inv.syncExternalPurchasedItems(['item_leather_boots']);
  assert.ok(inv.getItems().some((i) => i.id === 'item_leather_boots'));

  const waterBefore = inv.getItems().find((i) => i.id === 'inv_water_bottle')!.quantity;
  const used = inv.useConsumable('inv_water_bottle');
  assert.equal(used.ok, true);
  assert.equal(used.healthRestore, 12);
  assert.equal(inv.getItems().find((i) => i.id === 'inv_water_bottle')!.quantity, waterBefore - 1);

  assert.equal(inv.transferItem('inv_jacket_coastal', 'home_safe').ok, true);
  assert.equal(inv.getEquipped().clothing, null); // auto-unequipped when stored
  assert.equal(inv.toggleEquip('inv_jacket_coastal').equippedSlot, 'clothing'); // pulls back to backpack

  assert.equal(inv.repairItem('inv_diag_kit').ok, true);
  assert.equal(inv.getItems().find((i) => i.id === 'inv_diag_kit')!.conditionPct, 100);
  assert.equal(inv.dropItem('inv_smartphone').ok, false); // essential item protected
});

test('Unified Phases 116–120 coordinator: match->news bridge, snapshot roundtrip & no Phase 121', () => {
  const eco = new WorldEcosystemPhase116To120();
  const res = eco.stepCultureDay(1, { weather: 'clear' });
  assert.equal(res.settled, true);
  assert.ok(res.matchHeadline !== null);
  assert.ok(eco.media.getArticles().some((a) => a.headline === res.matchHeadline));
  assert.equal(eco.stepCultureDay(1).settled, false);

  const audit = eco.getPhase116To120Audit();
  assert.deepEqual(audit.phasesImplemented, [116, 117, 118, 119, 120]);
  assert.equal(audit.phase121Started, false);

  const snap = eco.exportSnapshot();
  const restored = new WorldEcosystemPhase116To120();
  assert.equal(restored.importSnapshot(snap), true);
  assert.equal(restored.getCurrentDay(), 1);
  assert.equal(restored.importSnapshot({ version: 999 }), false);
});
