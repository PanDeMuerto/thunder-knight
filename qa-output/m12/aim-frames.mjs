// The aim clip held at different times (0 to 1.0 s), standing, from the game camera and from the side: which frame
// keeps the gun out to the right where the camera sees it, the head steady. -> qa-output/m12/aim-frames-<view>.png
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const browser = await launch();
const { page, context } = await openStepped(browser, 'd1280', 'aim frames');
await page.evaluate(`(() => { const g = window.__game; g.devScene('empty'); g.hero.setGun('assaultRifle'); document.querySelector('#ui').style.display = 'none'; __frames(10, 1 / 30); })()`);
const dir = 'qa-output/m12/aim-frames/';
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const times = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
for (const view of ['game', 'side']) {
  for (let k = 0; k < times.length; k++) {
    const yaw = await page.evaluate(`(() => { const g = window.__game; const m = g.hero.model; m.aim.time = ${times[k]}; m.aim.paused = true; __step(1 / 60);
      const c = g.stage.camera; const h = g.hero.position; const p = c.position.clone(); const q = c.quaternion.clone();
      if ('${view}' === 'side') { c.position.set(h.x + 3.2, h.y + 1.3, h.z + 0.4); c.lookAt(h.x, h.y + 1.0, h.z); }
      c.updateMatrixWorld(); g.stage.render(); c.position.copy(p); c.quaternion.copy(q); c.updateMatrixWorld(); return 0; })()`);
    await page.screenshot({ path: `${dir}${view}-${String(k).padStart(2, '0')}.png`, clip: view === 'side' ? { x: 440, y: 160, width: 400, height: 420 } : { x: 380, y: 300, width: 300, height: 300 } });
  }
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}${view}-%02d.png`, '-vf', 'scale=180:-1,tile=11x1', '-frames:v', '1', `qa-output/m12/aim-frames-${view}.png`]);
  console.log(`aim-frames-${view}.png`);
}
await context.close();
await browser.close();
