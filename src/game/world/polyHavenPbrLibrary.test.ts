import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  POLY_HAVEN_PBR_ANISOTROPY,
  POLY_HAVEN_PBR_CATALOG,
  clampPbrAnisotropy,
  classifyMaterialSurfaceRole,
  computeRealMeterRepeat,
  configurePbrTexture,
  createPolyHavenPbrSceneUpgrader,
} from './polyHavenPbrLibrary';

describe('Poly Haven 2K CC0 PBR library', () => {
  it('defines verified 2K CC0 diffuse and roughness JPG URLs with 2 m pale stone tile', () => {
    const entries = Object.values(POLY_HAVEN_PBR_CATALOG);
    assert.equal(entries.length, 8);
    for (const entry of entries) {
      assert.equal(entry.license, 'CC0');
      assert.equal(entry.source, 'Poly Haven');
      assert.equal(entry.resolution, '2k');
      assert.match(entry.diffUrl, /^https:\/\/dl\.polyhaven\.org\/file\/ph-assets\/Textures\/jpg\/2k\/.*_diff_2k\.jpg$/);
      assert.match(entry.roughUrl, /^https:\/\/dl\.polyhaven\.org\/file\/ph-assets\/Textures\/jpg\/2k\/.*_rough_2k\.jpg$/);
      assert.ok(entry.tileMeters >= 1.0 && entry.tileMeters <= 4.0);
    }
    assert.equal(POLY_HAVEN_PBR_CATALOG.pale_stone.tileMeters, 2.0);
    assert.equal(POLY_HAVEN_PBR_ANISOTROPY, 8);
  });

  it('sets SRGBColorSpace on colour maps only, RepeatWrapping, and anisotropy 8 (clamped)', () => {
    const colorTex = new THREE.Texture();
    configurePbrTexture(colorTex, true, 16, 6, 30);
    assert.equal(colorTex.colorSpace, THREE.SRGBColorSpace);
    assert.equal(colorTex.wrapS, THREE.RepeatWrapping);
    assert.equal(colorTex.wrapT, THREE.RepeatWrapping);
    assert.equal(colorTex.anisotropy, 8);
    assert.equal(colorTex.repeat.x, 6);
    assert.equal(colorTex.repeat.y, 30);

    const roughTex = new THREE.Texture();
    configurePbrTexture(roughTex, false, 16, 6, 30);
    assert.equal(roughTex.colorSpace, THREE.NoColorSpace);
    assert.equal(roughTex.wrapS, THREE.RepeatWrapping);
    assert.equal(roughTex.wrapT, THREE.RepeatWrapping);
    assert.equal(roughTex.anisotropy, 8);

    assert.equal(clampPbrAnisotropy(4), 4);
    assert.equal(clampPbrAnisotropy(16), 8);
    assert.equal(clampPbrAnisotropy(0), 1);
  });

  it('scales stone repeats in real metres so one tile covers exactly 2 m', () => {
    const bridgeDeck = computeRealMeterRepeat(12, 1, 60, 2.0, false);
    assert.equal(bridgeDeck.x, 6);
    assert.equal(bridgeDeck.y, 30);

    const bridgePier = computeRealMeterRepeat(2, 8, 2, 2.0, true);
    assert.equal(bridgePier.x, 1);
    assert.equal(bridgePier.y, 4);
  });

  it('classifies bridges, trunks, canopies, banks and skips sky/water/FX/clearcoat/emissive', () => {
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'main_bridge_deck' }), 'pale_stone');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'oak_trunk_01' }), 'bark');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'pine_canopy_inst' }), 'leaves');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'river_bank_slope' }), 'soil');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'coastal_road_asphalt' }), 'asphalt');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'harbor_wood_pier' }), 'wood');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'lagoon_water' }), 'skip');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'sky_dome' }), 'skip');
    assert.equal(classifyMaterialSurfaceRole({ meshName: 'lamp_pool_glow' }), 'skip');
    assert.equal(
      classifyMaterialSurfaceRole({ meshName: 'sports_car_paint', isPhysicalClearcoatOrGlass: true }),
      'skip'
    );
    assert.equal(
      classifyMaterialSurfaceRole({ meshName: 'beacon_lamp', emissiveIntensity: 1.5 }),
      'skip'
    );
    assert.equal(
      classifyMaterialSurfaceRole({ meshName: 'city_wall_block', isBasicMaterial: true, colorHex: 0xcbd5e1 }),
      'plaster'
    );
  });

  it('upgrades flat-color scene meshes in place without altering geometry or skipping alphaTest cutouts', () => {
    const upgrader = createPolyHavenPbrSceneUpgrader(16);
    const scene = new THREE.Scene();

    const bridgeGeo = new THREE.BoxGeometry(12, 1, 60);
    const bridgeMesh = new THREE.Mesh(
      bridgeGeo,
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
    );
    bridgeMesh.name = 'lagoon_bridge_deck';
    scene.add(bridgeMesh);

    const bankGeo = new THREE.BoxGeometry(20, 0.5, 40);
    const bankMesh = new THREE.Mesh(
      bankGeo,
      new THREE.MeshLambertMaterial({ color: 0x7c6a52 })
    );
    bankMesh.name = 'lagoon_soil_bank';
    scene.add(bankMesh);

    const waterGeo = new THREE.PlaneGeometry(100, 100);
    const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x2f7f80 });
    waterMat.userData.isUnifiedLagoonWaterShader = true;
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.name = 'lagoon_water_surface';
    scene.add(waterMesh);

    const cutoutMap = new THREE.Texture();
    const leafMat = new THREE.MeshStandardMaterial({
      map: cutoutMap,
      alphaTest: 0.45,
      roughness: 0.8,
    });
    const leafMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), leafMat);
    leafMesh.name = 'palm_canopy_cards';
    scene.add(leafMesh);

    const stats = upgrader.upgradeSceneFlatColors(scene);
    assert.equal(stats.anisotropy, 8);
    assert.equal(stats.stoneTileMeters, 2.0);
    assert.equal(stats.upgradedMeshCount, 2);
    assert.equal(stats.preservedAlphaTestCount, 1);

    // Bridge upgraded to MeshStandardMaterial with pale_stone 2 m/tile repeat (6 x 30)
    assert.equal(bridgeMesh.geometry, bridgeGeo);
    const bMat = bridgeMesh.material as THREE.MeshStandardMaterial;
    assert.ok(bMat instanceof THREE.MeshStandardMaterial);
    assert.equal(bMat.map?.colorSpace, THREE.SRGBColorSpace);
    assert.equal(bMat.roughnessMap?.colorSpace, THREE.NoColorSpace);
    assert.equal(bMat.map?.wrapS, THREE.RepeatWrapping);
    assert.equal(bMat.map?.anisotropy, 8);
    assert.equal(bMat.map?.repeat.x, 6);
    assert.equal(bMat.map?.repeat.y, 30);
    assert.equal(bMat.roughness, 1.0);

    // Bank upgraded from MeshLambertMaterial to MeshStandardMaterial with soil PBR maps
    const bkMat = bankMesh.material as unknown as THREE.MeshStandardMaterial;
    assert.ok(bkMat instanceof THREE.MeshStandardMaterial);
    assert.equal(bkMat.userData.polyHavenPbrRole, 'soil');

    // Unified lagoon water shader untouched
    assert.equal(waterMesh.material, waterMat);

    // Cutout leaf card preserved its original cutout map and gained 2K leaves roughnessMap
    assert.equal((leafMesh.material as THREE.MeshStandardMaterial).map, cutoutMap);
    assert.equal(cutoutMap.colorSpace, THREE.SRGBColorSpace);
    assert.equal(cutoutMap.anisotropy, 8);
    assert.ok((leafMesh.material as THREE.MeshStandardMaterial).roughnessMap);

    // OpenGL normal maps attached to stone, bark, and soil with NoColorSpace and normalScale = (1, 1)
    assert.equal(POLY_HAVEN_PBR_CATALOG.pale_stone.normalGlUrl?.includes('_nor_gl_2k.jpg'), true);
    assert.equal(POLY_HAVEN_PBR_CATALOG.bark.normalGlUrl?.includes('_nor_gl_2k.jpg'), true);
    assert.equal(POLY_HAVEN_PBR_CATALOG.soil.normalGlUrl?.includes('_nor_gl_2k.jpg'), true);
    assert.ok(bMat.normalMap);
    assert.equal(bMat.normalMap?.colorSpace, THREE.NoColorSpace);
    assert.equal(bMat.normalMap?.wrapS, THREE.RepeatWrapping);
    assert.equal(bMat.normalMap?.anisotropy, 8);
    assert.equal(bMat.normalMap?.repeat.x, 6);
    assert.equal(bMat.normalMap?.repeat.y, 30);
    assert.equal(bMat.normalScale.x, 1);
    assert.equal(bMat.normalScale.y, 1);
    assert.ok(bkMat.normalMap);
    assert.equal(bkMat.normalMap?.colorSpace, THREE.NoColorSpace);
    assert.equal(bkMat.normalScale.x, 1);
    assert.equal(bkMat.normalScale.y, 1);

    // Live toggle off/on updates normalScale instantly without replacing maps
    upgrader.setNormalMapsEnabled(false);
    assert.equal(upgrader.getNormalMapsEnabled(), false);
    assert.equal(bMat.normalScale.x, 0);
    assert.equal(bkMat.normalScale.x, 0);
    upgrader.setNormalMapsEnabled(true);
    assert.equal(upgrader.getNormalMapsEnabled(), true);
    assert.equal(bMat.normalScale.x, 1);
    assert.equal(bkMat.normalScale.x, 1);

    // Verify stats include OpenGL normal-map metadata
    const finalStats = upgrader.getStats();
    assert.equal(finalStats.normalMapFormat, 'OpenGL (nor_gl)');
    assert.equal(finalStats.normalMapColorSpace, THREE.NoColorSpace);
    assert.equal(finalStats.normalMapScale, 1);
    assert.equal(finalStats.normalMapExpectedCount, 3);
    assert.deepEqual(finalStats.normalMappedRoles, ['pale_stone', 'bark', 'soil']);

    upgrader.dispose();
  });

  it('clamps fallback roughness values for materials without roughness maps into [0.6, 0.9]', async () => {
    const { clampFallbackRoughness } = await import('./polyHavenPbrLibrary');
    assert.equal(clampFallbackRoughness(0.2), 0.6);
    assert.equal(clampFallbackRoughness(0.75), 0.75);
    assert.equal(clampFallbackRoughness(0.99), 0.9);
    assert.equal(clampFallbackRoughness(Number.NaN), 0.78);
  });
});
