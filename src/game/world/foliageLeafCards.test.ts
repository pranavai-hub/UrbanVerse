import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  FoliageCardKind,
  buildBroadleafCardClusterGeometry,
  buildConiferBoughCardCrownGeometry,
  buildLeafCardRgba,
  buildLeafRosetteGeometry,
  buildPalmFrondCrownGeometry,
  createAlphaCutoutDepthMaterial,
  createAlphaToCoverageLeafMaterial,
  inspectLeafCardAlpha,
} from './foliageLeafCards';

const ALL_KINDS: FoliageCardKind[] = [
  'palm_frond',
  'broadleaf_spray',
  'conifer_bough',
  'fern_shrub',
];

test('foliageLeafCards: all botanical card alpha cutouts contain transparent, opaque, and AA fringe pixels', () => {
  for (const kind of ALL_KINDS) {
    const rgba = buildLeafCardRgba(kind, 128, false);
    assert.equal(rgba.length, 128 * 128 * 4);
    const stats = inspectLeafCardAlpha(rgba);
    assert.ok(stats.transparentPixels > stats.totalPixels * 0.2, `${kind}: expected real alpha cutout background`);
    assert.ok(stats.opaquePixels > stats.totalPixels * 0.15, `${kind}: expected substantial opaque leaf body`);
    assert.ok(stats.edgeAntiAliasPixels > 0, `${kind}: expected anti-aliased edge pixels for alphaToCoverage`);

    const neutral = buildLeafCardRgba(kind, 128, true);
    assert.equal(neutral.length, rgba.length);
  }
});

test('foliageLeafCards: leaf-card PBR materials enable alphaToCoverage, alphaTest cutout, DoubleSide, and matching depth packing', () => {
  for (const kind of ALL_KINDS) {
    const mat = createAlphaToCoverageLeafMaterial({
      kind,
      colorHex: 0x2f8f3e,
      neutralTint: true,
      alphaTest: 0.42,
    });
    assert.equal(mat.alphaToCoverage, true);
    assert.equal(mat.alphaTest, 0.42);
    assert.equal(mat.transparent, false);
    assert.equal(mat.side, THREE.DoubleSide);
    mat.dispose();
  }

  const depthMat = createAlphaCutoutDepthMaterial(null, 0.44);
  assert.equal(depthMat.depthPacking, THREE.RGBADepthPacking);
  assert.equal(depthMat.alphaTest, 0.44);
  assert.equal(depthMat.side, THREE.DoubleSide);
  depthMat.dispose();
});

test('foliageLeafCards: flat card geometry builders produce valid indexed BufferGeometries with UVs, normals, and bounds', () => {
  const geos = [
    buildPalmFrondCrownGeometry(10, 3.1, 1.4, 5.9),
    buildBroadleafCardClusterGeometry(2.15, 4.4, 9),
    buildConiferBoughCardCrownGeometry(2.7, 7.0, 1.8),
    buildLeafRosetteGeometry(0.85, 0.9, 5),
  ];

  for (const geo of geos) {
    assert.ok(geo.index && geo.index.count > 0);
    assert.ok(geo.attributes.position && geo.attributes.position.count > 0);
    assert.ok(geo.attributes.normal && geo.attributes.normal.count === geo.attributes.position.count);
    assert.ok(geo.attributes.uv && geo.attributes.uv.count === geo.attributes.position.count);
    assert.ok(geo.boundingSphere && geo.boundingSphere.radius > 0 && Number.isFinite(geo.boundingSphere.radius));
    geo.dispose();
  }
});
