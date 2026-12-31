import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  BODY_ARCHETYPES,
  CLOTHING_CATALOG,
  FACE_SHAPE_PRESETS,
  HAIR_STYLE_LIBRARY,
  NPC_100_PROFESSION_TEMPLATES,
  NPCIdentityRegistry,
  PRESERVED_HERO_CHARACTER_SPECS,
  PROFESSION_TEMPLATE_QUOTAS,
  SUPPORTED_NPC_ANIMATION_STATES,
  auditNpcDesignLibrary,
  isPreservedStoryCharacter,
  resolveNpcCharacterLodTier,
  selectProfessionTemplateForRegion,
} from './npcCharacterDesignLibrary';
import { createLodNpcCharacter } from './npcCharacterLodBuilder';
import { createHumanoidSkeleton } from '../characters/humanoidSkeleton';

test('Phase 36 Audit: Exactly 100 distinct profession templates matching all 13 category quotas + full clothing/face/hair libraries', () => {
  const audit = auditNpcDesignLibrary();
  assert.equal(audit.valid, true, `Phase 36 audit issues: ${audit.issues.join('; ')}`);
  assert.equal(audit.totalTemplates, 100);

  // Verify exact category counts required by Phase 36 specification
  assert.equal(audit.categoryCounts.office_worker, 12);
  assert.equal(audit.categoryCounts.shopkeeper_owner, 10);
  assert.equal(audit.categoryCounts.restaurant_cafe, 8);
  assert.equal(audit.categoryCounts.police_security, 8);
  assert.equal(audit.categoryCounts.medical_emergency, 6);
  assert.equal(audit.categoryCounts.teacher_student, 8);
  assert.equal(audit.categoryCounts.construction_industrial, 8);
  assert.equal(audit.categoryCounts.driver_transit, 8);
  assert.equal(audit.categoryCounts.architect_engineer, 5);
  assert.equal(audit.categoryCounts.farmer_rural, 6);
  assert.equal(audit.categoryCounts.tourist_visitor, 8);
  assert.equal(audit.categoryCounts.port_airport, 5);
  assert.equal(audit.categoryCounts.entertainment_hospitality, 8);

  const sumQuotas = Object.values(PROFESSION_TEMPLATE_QUOTAS).reduce((a, b) => a + b, 0);
  assert.equal(sumQuotas, 100);

  // Verify Everyday + Professional + Outdoor/Regional clothing library completeness
  const clothingEntries = Object.values(CLOTHING_CATALOG);
  assert.ok(clothingEntries.filter((c) => c.category === 'everyday').length >= 11);
  assert.ok(clothingEntries.filter((c) => c.category === 'professional').length >= 11);
  assert.ok(clothingEntries.filter((c) => c.category === 'outdoor_regional').length >= 7);

  // Face, hair & body archetypes
  assert.ok(Object.keys(FACE_SHAPE_PRESETS).length >= 8);
  assert.ok(HAIR_STYLE_LIBRARY.length >= 9);
  assert.ok(Object.keys(BODY_ARCHETYPES).length >= 10);
  assert.ok(Object.values(BODY_ARCHETYPES).every((b) => b.nonSexualizedValidated));
  assert.ok(SUPPORTED_NPC_ANIMATION_STATES.includes('sit') && SUPPORTED_NPC_ANIMATION_STATES.includes('vehicle_entry'));
});

test('Phase 36 Articulated Human Skeleton, Existing Cast Preservation & Regional Profession Distribution', () => {
  // Verify Phoenix Carter, Celeste Morgan, and established cast remain strictly protected
  assert.equal(isPreservedStoryCharacter('phoenix_carter'), true);
  assert.equal(isPreservedStoryCharacter('celeste_morgan'), true);
  assert.equal(isPreservedStoryCharacter('npc_arjun_mehta'), true);
  assert.equal(isPreservedStoryCharacter('npc_maya_lin'), true);
  assert.equal(PRESERVED_HERO_CHARACTER_SPECS.phoenix_carter.id, 'phoenix_carter');
  assert.equal(PRESERVED_HERO_CHARACTER_SPECS.celeste_morgan.id, 'celeste_morgan');

  // Verify articulated 45-bone human skeleton compatibility with fingers, thumbs, and toes
  const sampleTpl = NPC_100_PROFESSION_TEMPLATES[0];
  const skel = createHumanoidSkeleton(sampleTpl.appearance.proportions);
  assert.ok(skel.bones.Hips && skel.bones.Spine && skel.bones.Chest && skel.bones.Neck && skel.bones.Head);
  assert.ok(skel.bones.LeftHand && skel.bones.RightHand && skel.bones.LeftFoot && skel.bones.RightFoot);
  assert.ok(skel.skeleton.bones.length >= 40, 'Expected full articulated human skeleton with hands/feet');

  // Regional profession distribution matches districts realistically
  const farmTpl = selectProfessionTemplateForRegion('greenfield_farms', 101);
  assert.ok(['farmer_rural', 'shopkeeper_owner', 'driver_transit', 'teacher_student'].includes(farmTpl.category));
  const indTpl = selectProfessionTemplateForRegion('ironridge_industrial', 202);
  assert.ok(['construction_industrial', 'driver_transit', 'architect_engineer', 'port_airport', 'police_security'].includes(indTpl.category));
});

test('Phase 36 Compact 600,000-Scalable Persistent Identity System & 4-Tier Visual LOD Lifecycle', () => {
  const registry = new NPCIdentityRegistry();
  assert.equal(registry.maxSupportedCapacity, 600_000);

  // Deterministic identity consistency across high-index IDs without instantiating 600,000 models
  const a1 = registry.getIdentity(482_915);
  const a2 = registry.getIdentity(482_915);
  assert.deepEqual(a1, a2, 'Identity generation must be 100% deterministic for persistence');
  assert.equal(a1.id, 'citizen_482915');

  const frostpeakCitizen = registry.getIdentity(150_001, 'frostpeak_mountains');
  assert.equal(frostpeakCitizen.homeSettlementId, 'frostpeak_mountains');

  // Verify 4-tier LOD distance policy
  assert.equal(resolveNpcCharacterLodTier(18), 'near');
  assert.equal(resolveNpcCharacterLodTier(72), 'medium');
  assert.equal(resolveNpcCharacterLodTier(175), 'far');
  assert.equal(resolveNpcCharacterLodTier(350), 'very_far');

  // Verify Three.js LOD character switches cleanly across all 4 tiers and disposes cleanly
  const scene = new THREE.Scene();
  const vis = createLodNpcCharacter(registry.getIdentity(12));
  scene.add(vis.root);

  assert.equal(vis.updateLodAndAnimate({ distanceMeters: 420, dtSec: 0.05, speedMps: 1.2 }), 'very_far');
  assert.equal(vis.root.visible, false);

  assert.equal(vis.updateLodAndAnimate({ distanceMeters: 160, dtSec: 0.05, speedMps: 1.2 }), 'far');
  assert.equal(vis.root.visible, true);

  assert.equal(vis.updateLodAndAnimate({ distanceMeters: 65, dtSec: 0.05, speedMps: 1.2 }), 'medium');
  assert.equal(vis.root.visible, true);

  assert.equal(vis.updateLodAndAnimate({ distanceMeters: 15, dtSec: 0.05, speedMps: 1.2, isTalking: true }), 'near');
  assert.equal(vis.root.visible, true);

  vis.dispose();
  assert.equal(vis.root.parent, null);
});
