import * as THREE from 'three';

/**
 * A seamless cloud noise texture for the sky (1.3.0): fractal gradient noise that tiles, made at load (a few
 * milliseconds) instead of downloaded. The same idea as the Godot noise textures Binbun's sky shader samples.
 * `cells`: the first octave's cells across the tile; each octave doubles them and halves its weight.
 */
export function cloudNoise(size: number, cells: number, octaves: number, seed: number): THREE.DataTexture {
  const field = new Float32Array(size * size);
  let lo = Infinity;
  let hi = -Infinity;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      let amp = 1;
      let period = cells;
      for (let o = 0; o < octaves; o++) {
        v += amp * gradient((x / size) * period, (y / size) * period, period, seed + o * 101);
        amp *= 0.5;
        period *= 2;
      }
      field[y * size + x] = v;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < field.length; i++) {
    const n = Math.round(((field[i]! - lo) / (hi - lo)) * 255);
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = n;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** A pseudo-random unit gradient for a lattice corner, wrapped every `period` cells so the tile repeats. */
function corner(ix: number, iy: number, period: number, seed: number): [number, number] {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  const a = ((h >>> 0) / 4294967296) * Math.PI * 2;
  return [Math.cos(a), Math.sin(a)];
}

/** Perlin-style gradient noise at (x, y), in about −0.7 to 0.7, tiling every `period` cells. */
function gradient(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const dot = (ix: number, iy: number): number => {
    const [gx, gy] = corner(ix, iy, period, seed);
    return gx * (x - ix) + gy * (y - iy);
  };
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = dot(x0, y0) + u * (dot(x0 + 1, y0) - dot(x0, y0));
  const b = dot(x0, y0 + 1) + u * (dot(x0 + 1, y0 + 1) - dot(x0, y0 + 1));
  return a + v * (b - a);
}
