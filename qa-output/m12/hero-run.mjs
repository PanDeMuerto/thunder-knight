// The hero's legs in motion (1.1.0 review): running forward, diagonally, sideways and back, and turning while
// running, from the side and from the game camera. Frames every 1/30 s go to qa-output/m12/run-<name>/, and a contact
// sheet per move (one cycle and a bit, so the loop's seam shows) to qa-output/m12/run-<name>.png.
// Usage: node qa-output/m12/hero-run.mjs [side|game]  (needs `npm run dev`)
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const view = process.argv[2] ?? 'side';
const browser = await launch();
const { page, context, errors } = await openStepped(browser, 'd1280', 'hero run');
await page.evaluate(`(() => { const g = window.__game; g.devScene('empty'); g.hero.setGun('smg');
  for (const k of ['moveX', 'moveY']) Object.defineProperty(g.input, k, { get: () => window['__' + k] ?? 0, set() {}, configurable: true });
  document.querySelector('#ui').style.display = 'none';
  window.__cam = () => {
    const c = g.stage.camera; const h = g.hero.position;
    if ('${view}' !== 'side') return;
    // Drawn from the side, then the game's camera is put back so its aim (the crosshair) isn't disturbed.
    const p = c.position.clone(); const q = c.quaternion.clone();
    c.position.set(h.x + 4.2, h.y + 1.1, h.z + 0.6); c.lookAt(h.x, h.y + 0.75, h.z); c.updateMatrixWorld(); g.stage.render();
    c.position.copy(p); c.quaternion.copy(q); c.updateMatrixWorld();
  };
})()`);
// [name, js before, frames]
const moves = [
  ['forward', `__moveY = 1; __moveX = 0;`, 40],
  ['diagonal', `__moveY = 0.7; __moveX = 0.7;`, 40],
  ['strafe', `__moveY = 0; __moveX = 1;`, 40],
  ['back', `__moveY = -1; __moveX = 0;`, 40],
  ['turning', `__moveY = 1; __moveX = 0; window.__turn = true;`, 40],
];
for (const [name, js, frames] of moves) {
  const dir = `qa-output/m12/run-${name}/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await page.evaluate(`(() => { window.__turn = false; ${js} __frames(20, 1 / 30); })()`);
  for (let f = 0; f < frames; f++) {
    await page.evaluate(`(() => { const g = window.__game; if (window.__turn) { g.input.lookX += 2.4; g.input.sinceLook = 0; } __step(1 / 30); __cam(); })()`);
    await page.screenshot({ path: `${dir}${String(f).padStart(3, '0')}.png`, clip: view === 'side' ? { x: 390, y: 110, width: 500, height: 500 } : { x: 340, y: 160, width: 600, height: 560 } });
  }
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}%03d.png`, '-vf', 'select=not(mod(n\\,2)),scale=200:-1,tile=10x2', '-frames:v', '1', `qa-output/m12/run-${name}-${view}.png`]);
  console.log(`run-${name}-${view}.png`);
}
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await context.close();
await browser.close();
