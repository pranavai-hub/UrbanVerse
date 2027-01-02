import type * as THREE from 'three';

let sharedGoldenHdri: THREE.DataTexture | null = null;

export function setSharedPenthouseHdri(tex: THREE.DataTexture | null): void {
  sharedGoldenHdri = tex;
}

export function getSharedPenthouseHdri(): THREE.DataTexture | null {
  return sharedGoldenHdri;
}
