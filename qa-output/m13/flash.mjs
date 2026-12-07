// The new effects (1.3.0), by eye: the muzzle flash on three guns from the side and from behind, a hit's star on
// armour and a blast's ring on the ground, each a moment after it starts.
// Usage: node qa-output/m13/flash.mjs  (needs `npm run dev`) -> qa-output/m13/flash.png
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const dir = 'qa-output/m13/flash/';
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const browser = await launch();
const { page, context, errors } = await openStepped(browser, 'd1280', 'flash');
await page.evaluate(`(() => { const g = window.__game; g.devScene('empty');
  document.querySelector('#ui').style.display = 'none';
  // Draws from a given spot, then puts the game's camera back.
  window.__from = (dx, dy, dz, lx, ly, lz) => {
    const c = g.stage.camera; const h = g.hero.position;
    const p = c.position.clone(); const q = c.quaternion.clone();
    c.position.set(h.x + dx, h.y + dy, h.z + dz); c.lookAt(h.x + lx, h.y + ly, h.z + lz); c.updateMatrixWorld(); g.stage.render();
    c.position.copy(p); c.quaternion.copy(q); c.updateMatrixWorld();
  };
  __frames(30, 1 / 30);
})()`);
let n = 0;
const shot = async () => page.screenshot({ path: `${dir}${String(n++).padStart(3, '0')}.png`, clip: { x: 340, y: 110, width: 600, height: 500 } });
for (const gun of ['pistol', 'smg', 'shotgun']) {
  for (const [dx, dy, dz, lx, ly, lz] of [
    [3.2, 1.4, -0.9, 0, 1.25, -0.9],
    [-1.6, 1.9, 2.6, 0.2, 1.3, -1.5],
  ]) {
    await page.evaluate(`(() => { const g = window.__game; g.hero.setGun('${gun}'); __frames(4, 1 / 30); g.hero.fire(${gun === 'shotgun' ? 0.34 : gun === 'smg' ? 0.26 : 0.22}); __step(1 / 120); __from(${dx}, ${dy}, ${dz}, ${lx}, ${ly}, ${lz}); })()`);
    await shot();
  }
}
// A hit's star and a blast's ring, 0.03 s and 0.15 s in.
for (const t of [0.03, 0.15]) {
  await page.evaluate(`(() => { const g = window.__game; const h = g.hero.position;
    const { PUFFS } = window.__fx ?? {};
    g.effects.puff(h.clone().add({ x: 1.2, y: 1.4, z: -3 }), g.effects.constructor.PUFFS ?? window.__PUFFS ?? g.__PUFFS?.spark);
  })()`).catch(() => {});
  await page.evaluate(`(() => { const g = window.__game; const h = g.hero.position;
    const spark = { count: 5, color: 0xffe08a, size: 0.05, grow: 0.2, speed: 4, lift: 1, gravity: 9, life: 0.22, alpha: 1 };
    g.effects.glint(h.clone().add({ x: 1.2, y: 1.4, z: -3 }), { cell: 4, size: 0.55, life: 0.09, color: 0xfff2c0, alpha: 0.95, flat: false });
    g.effects.glint({ x: h.x - 2, y: g.field.heightAt(h.x - 2, h.z - 6) + 0.06, z: h.z - 6 }, { cell: 5, size: 5.5, life: 0.38, color: 0xfff6e6, alpha: 0.55, flat: true });
    g.effects.update(${t}); __from(0.8, 2.4, 3.5, 0, 0.8, -4); })()`);
  await shot();
}
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}%03d.png`, '-vf', 'scale=300:-1,tile=4x2', '-frames:v', '1', 'qa-output/m13/flash.png']);
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await context.close();
await browser.close();
console.log('flash.png');

