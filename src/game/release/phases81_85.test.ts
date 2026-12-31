import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  VoiceConversationController,
  probeVoiceCapabilities,
} from '../npcs/voiceConversationService';
import { runPhase81AiAndGameplayValidation } from '../npcs/aiAndGameplayValidationPhase81';
import {
  AdaptiveQualityGovernor,
  detectDeviceCapabilities,
  mapPresetToCloudPreset,
  resolveExtendedQualityProfile,
} from '../engine/deviceCapabilitiesPhase82';
import { runPhase83PerformanceStressBenchmark } from '../engine/performanceStressPhase83';
import {
  SAVE_SCHEMA_VERSION,
  normalizeGraphicsPresetForCloudRules,
  normalizeWeatherForCloudRules,
  parseAndValidateLocalSave,
  resolveSaveConflict,
  safeReadLocalSaveWithRecovery,
  safeWriteLocalSaveEnvelope,
  wrapLocalSaveEnvelope,
} from '../saves/saveIntegrityPhase84';
import { runPhase85FinalReleaseAudit } from './finalReleaseAuditPhase85';

function createMemoryStorage(): Pick<Storage, 'getItem' | 'setItem'> & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('Phases 81–85: AI/Gameplay, Device Optimization, Stress, Save Integrity & Final Release', () => {
  it('Phase 81: validates AI/gameplay systems honestly without exposing hidden endings or faking voice AI', async () => {
    const caps = probeVoiceCapabilities({ hasExternalLlmEndpoint: false });
    assert.equal(caps.hasExternalLlmEndpoint, false);
    assert.notEqual(caps.status, 'ready_with_provider');

    const vc = new VoiceConversationController(null);
    const reply = await vc.sendTranscriptToProvider({
      npcId: 'npc_0',
      npcName: 'Test Citizen',
      npcPersonalitySummary: 'Friendly',
      transcript: 'Hello',
    });
    assert.equal(reply.ok, false);
    assert.equal(reply.reply, null);

    const report = runPhase81AiAndGameplayValidation();
    assert.equal(report.passed, true, `Phase 81 failures: ${report.failures.join('; ')}`);
    assert.equal(report.npcPopulationTarget, 600_000);
    assert.equal(report.wildlifeIdentityTarget, 200_000);
    assert.equal(report.hiddenEndingsExposedInReport, false);
    assert.equal(report.voiceExternalCredentialsConfigured, false);
    assert.ok(report.classifications.length >= 6);
    assert.ok(report.dialogueContextDiffPassed);
    assert.ok(report.economyCalculationPassed);
  });

  it('Phase 82: detects phone/desktop/software WebGL capabilities, supports Custom preset, and dampens FPS oscillation', () => {
    const phone = detectDeviceCapabilities({
      viewportWidth: 390,
      viewportHeight: 844,
      maxTouchPoints: 5,
      hasFinePointer: false,
      deviceMemoryGb: 4,
      hardwareConcurrency: 4,
      webglVersion: 2,
      rendererString: 'Adreno 618',
    });
    assert.equal(phone.formFactor, 'phone');
    assert.equal(phone.recommendedPreset, 'Medium');

    const desktop = detectDeviceCapabilities({
      viewportWidth: 1920,
      viewportHeight: 1080,
      maxTouchPoints: 0,
      hasFinePointer: true,
      deviceMemoryGb: 16,
      hardwareConcurrency: 12,
      webglVersion: 2,
      rendererString: 'NVIDIA RTX 4070',
    });
    assert.equal(desktop.formFactor, 'desktop');
    assert.equal(desktop.recommendedPreset, 'Ultra');

    const swift = detectDeviceCapabilities({
      rendererString: 'Google SwiftShader',
      viewportWidth: 1440,
      viewportHeight: 900,
    });
    assert.equal(swift.isSoftwareRenderer, true);
    assert.equal(swift.recommendedPreset, 'Low');

    const custom = resolveExtendedQualityProfile('Custom', false, false, {
      cameraFar: 2800,
      aoEnabled: false,
    });
    assert.equal(custom.extendedPreset, 'Custom');
    assert.equal(custom.cameraFar, 2800);
    assert.equal(mapPresetToCloudPreset('Custom'), 'High');

    const gov = new AdaptiveQualityGovernor('High');
    // Brief 1s dip must NOT trigger oscillation
    assert.equal(gov.sample(20, 1.0).changed, false);
    // Sustained 4s low FPS steps down one tier cleanly
    assert.equal(gov.sample(20, 3.5).changed, true);
    assert.equal(gov.getCurrentPreset(), 'Medium');
    // Cooldown prevents immediate thrashing
    assert.equal(gov.sample(20, 2.0).changed, false);
  });

  it('Phase 83: completes repeatable world, 600k NPC, wildlife, vehicle, water, and streaming stress benchmarks', () => {
    const report = runPhase83PerformanceStressBenchmark();
    assert.equal(report.passed, true, `Failed scenarios: ${report.scenarios.filter((s) => !s.passed).map((s) => s.scenarioId).join(', ')}`);
    assert.ok(report.worldLocationsTested >= 17);
    assert.equal(report.npcIdentityTarget, 600_000);
    assert.equal(report.wildlifeIdentityTarget, 200_000);
    assert.equal(report.unifiedVehiclesTested, 249);
    assert.equal(report.measurementKind, 'measured_cpu_microbenchmark');
    assert.ok(report.untestedPhysicalDevices.length >= 3);
  });

  it('Phase 84: validates checksummed envelopes, recovers corrupted saves from backup, migrates legacy saves, and protects newer revisions', () => {
    assert.equal(normalizeWeatherForCloudRules('snow'), 'overcast');
    assert.equal(normalizeWeatherForCloudRules('rain'), 'rain');
    assert.equal(normalizeGraphicsPresetForCloudRules('Custom'), 'High');

    const mem = createMemoryStorage();
    const saveV1 = {
      displayName: 'Pranav',
      credits: 12000,
      saveRevision: 2,
      completedMissionIds: ['step_4_pranav_bridge'],
    };
    const w1 = safeWriteLocalSaveEnvelope(saveV1, mem);
    assert.equal(w1.ok, true);
    assert.equal(w1.envelope.schemaVersion, SAVE_SCHEMA_VERSION);

    const saveV2 = {
      displayName: 'Phoenix Carter',
      credits: 65000,
      saveRevision: 3,
      completedMissionIds: ['step_4_phoenix_bridge'],
    };
    const w2 = safeWriteLocalSaveEnvelope(saveV2, mem);
    assert.equal(w2.ok, true);

    // Corrupt primary save and verify seamless recovery from rolling backup
    mem.setItem('urbanverse_save_v2', '{corrupted-json');
    const recovered = safeReadLocalSaveWithRecovery<Record<string, unknown>>(mem);
    assert.equal(recovered.diagnostics.recoveredFromBackup, true);
    assert.equal(recovered.data?.displayName, 'Phoenix Carter');
    assert.equal(recovered.data?.credits, 12000);

    // Legacy raw save migrates cleanly without losing progress
    const legacy = parseAndValidateLocalSave<Record<string, unknown>>(
      JSON.stringify({
        displayName: 'Chandrima',
        activeCharacter: 'chandrima',
        credits: 9000,
        chandrimaRelationshipScore: 84,
      })
    );
    assert.equal(legacy.corrupted, false);
    assert.equal(legacy.migrated, true);
    assert.equal(legacy.data?.displayName, 'Celeste Morgan');
    assert.equal(legacy.data?.celesteRelationshipScore, 84);

    // Tampered checksum is rejected as corrupted
    const env = wrapLocalSaveEnvelope({ credits: 500 });
    const tampered = parseAndValidateLocalSave(
      JSON.stringify({ ...env, payload: { credits: 999999 } })
    );
    assert.equal(tampered.corrupted, true);
    assert.equal(tampered.data, null);

    // Conflict resolution never overwrites newer valid local progress with older cloud data
    const conflict = resolveSaveConflict(
      { saveRevision: 7, completedMissionIds: ['m1', 'm2'], credits: 80000 },
      { saveRevision: 5, completedMissionIds: ['m1'], credits: 40000 }
    );
    assert.equal(conflict.winner, 'merged_local_newer');
    assert.equal(conflict.data?.saveRevision, 7);
  });

  it('Phase 85: produces truthful final release preparation audit without deploying or exposing hidden endings', () => {
    const release = runPhase85FinalReleaseAudit({ rendererString: 'Google SwiftShader' });
    assert.equal(release.project, 'URBANVERSE');
    assert.equal(release.roadmap, 'ORIGINAL 85 PHASES');
    assert.equal(release.status, 'FINAL RELEASE PREPARATION');
    assert.equal(release.phase79Passed, true);
    assert.equal(release.phase80Passed, true);
    assert.equal(release.phase81Passed, true);
    assert.equal(release.phase83Passed, true);
    assert.equal(release.releaseReadiness, 'CONDITIONALLY READY');
    assert.equal(release.hiddenEndingsExposedInUi, false);
    assert.equal(release.firebasePermissionsModified, false);
    assert.equal(release.autoDeployed, false);
    assert.equal(release.pwaStatus, 'NOT IMPLEMENTED');
  });
});
