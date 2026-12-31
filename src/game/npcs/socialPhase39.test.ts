import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldPopulation600kDatabase } from './worldPopulation600k';
import {
  ALL_EMOTION_STATES,
  ALL_PERSONALITY_TRAITS,
  NpcSocialInteractionSystem,
  deriveNpcPersonalityProfile,
} from './npcSocialInteractionSystem';

test('Phase 39: 12-trait multi-trait personalities, 8 restrained emotional states, and preserved story cast relationships', () => {
  assert.equal(ALL_PERSONALITY_TRAITS.length, 12);
  assert.equal(ALL_EMOTION_STATES.length, 8);

  const seenPrimary = new Set<string>();
  const seenCombos = new Set<string>();
  for (let i = 0; i < 400; i++) {
    const p = deriveNpcPersonalityProfile(`uv_npc_${i}`, i);
    seenPrimary.add(p.primary);
    seenCombos.add(`${p.primary}+${p.secondary}+${p.tertiary}`);
    assert.notEqual(p.primary, p.secondary);
    assert.notEqual(p.secondary, p.tertiary);
    assert.notEqual(p.primary, p.tertiary);
  }
  assert.equal(seenPrimary.size, 12, 'All 12 personality traits should be represented');
  assert.ok(seenCombos.size >= 80, `Expected diverse multi-trait combinations, got ${seenCombos.size}`);

  const social = new NpcSocialInteractionSystem();
  // Verify Phoenix Carter & Celeste Morgan relationship is preserved intact
  const heroRel = social.getRelationship('phoenix_carter', 'celeste_morgan');
  assert.ok(heroRel, 'Phoenix Carter & Celeste Morgan canonical tie must exist');
  assert.ok(heroRel!.familiarity >= 90 && heroRel!.trust >= 90);

  // Verify emotional state transitions respect cooldown and respond to context
  const e1 = social.evaluateContextualEmotion('uv_npc_000105', {
    gameHour: 14.0,
    weather: 'storm',
    activity: 'recreation',
  });
  assert.equal(e1.state, 'worried');

  // Within cooldown window (0.05h later), normal minor changes should not thrash emotion
  const e2 = social.evaluateContextualEmotion('uv_npc_000105', {
    gameHour: 14.05,
    weather: 'clear',
    activity: 'working',
  });
  assert.equal(e2.state, 'worried', 'Restrained cooldown prevents constant emotional thrashing');

  // After cooldown, clear recreation transitions smoothly to happy
  const e3 = social.evaluateContextualEmotion('uv_npc_000105', {
    gameHour: 14.5,
    weather: 'clear',
    activity: 'recreation',
  });
  assert.equal(e3.state, 'happy');
  assert.equal(e3.facialExpression, 'happy');
});

test('Phase 39: NPC-to-Player & NPC-to-NPC conversations, anti-repetition dialogue, social memory, and persistence', () => {
  const pop = new WorldPopulation600kDatabase(12_000);
  const social = new NpcSocialInteractionSystem();
  const npcA = pop.hydrateFullIdentity(120);
  const npcB = pop.hydrateFullIdentity(121);

  // Player initiates conversation twice -> second response must not repeat identical body line
  const c1 = social.conductConversation(npcA, 'phoenix_carter', {
    gameHour: 11.0,
    weather: 'clear',
    activity: 'working',
  });
  assert.equal(c1.dialogueSource, 'local_deterministic_dialogue');
  assert.equal(c1.speakerName, npcA.displayName);
  assert.ok(c1.greetingLine.length > 0 && c1.bodyLine.length > 0 && c1.closingLine.length > 0);
  assert.equal(social.canConverseNow(npcA.id, 'phoenix_carter', 11.05), false, 'Cooldown should be active');
  assert.equal(social.canConverseNow(npcA.id, 'phoenix_carter', 11.5), true, 'Cooldown should expire after 15 min');

  const c2 = social.conductConversation(npcA, 'phoenix_carter', {
    gameHour: 11.5,
    weather: 'clear',
    activity: 'working',
  });
  assert.notEqual(c2.bodyLine, c1.bodyLine, 'Anti-repetition guard should vary consecutive dialogue');
  assert.ok(c2.relationshipUpdated.familiarity > c1.relationshipUpdated.familiarity);
  assert.ok(social.getMemoriesFor(npcA.id).length >= 2);

  // Asking for directions
  const cDir = social.conductConversation(npcB, 'phoenix_carter', {
    gameHour: 12.0,
    weather: 'clear',
    askingDirectionsTo: 'Vice Bay Marina',
  });
  assert.equal(cDir.interactionKind, 'giving_directions');
  assert.ok(cDir.bodyLine.includes('Vice Bay Marina'));

  // Sparse storage: only interacted pairs exist (never N^2)
  assert.ok(social.getRelationshipCount() < 20, 'Relationships must stay sparse');

  // Persistence round-trip
  const snap = social.exportCompactSnapshot();
  const reloaded = new NpcSocialInteractionSystem();
  reloaded.importCompactSnapshot(snap);
  const restoredRel = reloaded.getRelationship(npcA.id, 'phoenix_carter');
  assert.ok(restoredRel);
  assert.equal(restoredRel!.interactionCount, 2);
});

test('Phase 39: Social groups form/dissolve cleanly and crowd personal-space prevents overlapping walkways', () => {
  const social = new NpcSocialInteractionSystem();

  const grp = social.formSocialGroup('cafe_chat', 12, -18, ['uv_npc_101', 'uv_npc_102', 'uv_npc_103'], 13.0);
  assert.equal(grp.memberIds.length, 3);
  assert.equal(social.getActiveGroups().length, 1);

  // Group persists after 30 min, dissolves cleanly after 2 hours
  assert.equal(social.dissolveStaleGroups(13.5), 0);
  assert.equal(social.dissolveStaleGroups(15.0), 1);
  assert.equal(social.getActiveGroups().length, 0);

  // Crowd personal-space separation prevents overlap when NPCs stand on identical coordinates
  const sep = social.computePersonalSpaceSeparation(
    'uv_npc_101',
    { x: 10, z: 10 },
    [
      { id: 'uv_npc_102', x: 10, z: 10 },
      { id: 'uv_npc_103', x: 10.3, z: 10.1 },
      { id: 'uv_npc_104', x: 9.8, z: 10.2 },
    ]
  );
  assert.ok(Math.hypot(sep.pushX, sep.pushZ) > 0.1, 'Overlapping NPCs must receive separation vector');
  assert.equal(sep.crowded, true);
  assert.equal(sep.yieldToWalkway, true);
});
