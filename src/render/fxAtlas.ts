import * as THREE from 'three';

/**
 * The effects atlas (1.3.0, `npm run assets:fx`): six greyscale glow masks from Binbun's CC0 effect packs, side by
 * side. Effects tint them.
 */
export const FX_CELL = { frontA: 0, frontB: 1, sideA: 2, sideB: 3, star: 4, ring: 5 } as const;
const CELLS = 6;

let texture: THREE.Texture | null = null;

/** The atlas, loaded once (a missing file leaves effects blank, never broken). */
export function fxTexture(): THREE.Texture {
  if (!texture) {
    texture = new THREE.TextureLoader().load('assets/fx/flashes.png');
    texture.colorSpace = THREE.NoColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return texture;
}

/** A quad's texture coordinates moved onto one cell (a hair inside it, so neighbours never bleed in). */
export function onCell(geometry: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const uv = geometry.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (cell + 0.01 + uv.getX(i) * 0.98) / CELLS);
  uv.needsUpdate = true;
  return geometry;
}

export const FX_CELLS = CELLS;
