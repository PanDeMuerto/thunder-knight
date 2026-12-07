// Builds the effects atlas (1.3.0) from Binbun's CC0 effect textures (itch.io: Muzzle Flash VFX, Impact VFX) in
// C:\PROJECTS\ASSETS\3D\binbun: six greyscale glow masks, 128 px each, side by side in public/assets/fx/flashes.png.
//   npm run assets:fx
// Cells (content/fx.ts names them): 0–1 a muzzle flash seen from behind, 2–3 the flash from the side, 4 a hit's star,
// 5 a blast's ring. The game tints them. The vendor packs themselves are never copied into the repo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const B = process.env.BINBUN ?? 'C:/PROJECTS/ASSETS/3D/binbun';
const MUZZLE = `${B}/MuzzleFlashVFX/assets/BinbunVFX/shared/texture`;
const IMPACT = `${B}/ImpactVFX/ImpactVFX/assets/BinbunVFX/shared/texture`;
const CELLS = [
  `${MUZZLE}/flash_front/flash_front_01.png`,
  `${MUZZLE}/flash_front/flash_front_04.png`,
  `${MUZZLE}/flash_side/flash_side_01.png`,
  `${MUZZLE}/flash_side/flash_side_03.png`,
  `${IMPACT}/flash/flash_01.png`,
  `${IMPACT}/flare/flare_02.png`,
];
const SIZE = 128;
const OUT = fileURLToPath(new URL('../../public/assets/fx/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const inputs = CELLS.flatMap((f) => ['-i', f]);
const scaled = CELLS.map((_, i) => `[${i}]scale=${SIZE}:${SIZE}:flags=lanczos,format=gray[c${i}]`).join(';');
const stack = `${CELLS.map((_, i) => `[c${i}]`).join('')}hstack=${CELLS.length}`;
const path = `${OUT}flashes.png`;
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${scaled};${stack}`, '-frames:v', '1', path]);
console.log(`flashes.png ${(statSync(path).size / 1024).toFixed(0)} KB, ${CELLS.length} cells of ${SIZE} px`);
