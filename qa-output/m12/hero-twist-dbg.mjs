// Logs, per frame, how far the hero's chest and head face away from his root (yaw, degrees), standing and running,
// with the clips' times, to find where the torso twists.
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const browser = await launch();
const { page, context } = await openStepped(browser, 'd1280', 'hero twist');
const rows = await page.evaluate(`(() => { const g = window.__game; g.devScene('empty'); g.hero.setGun('smg');
  for (const k of ['moveX', 'moveY']) Object.defineProperty(g.input, k, { get: () => window['__' + k] ?? 0, set() {}, configurable: true });
  const m = g.hero.model; const out = [];
  const Q = m.root.quaternion.constructor; const V = m.root.position.constructor;
  const model = m.root.children[0];
  const bone = (n) => model.getObjectByName(n);
  const chest = bone('chest'), head = bone('head'), hips = bone('hips');
  const yawOf = (o) => { const rq = m.root.getWorldQuaternion(new Q()).invert(); const q = rq.multiply(o.getWorldQuaternion(new Q()));
    const f = new V(0, 0, 1).applyQuaternion(q); return Math.round(Math.atan2(f.x, f.z) * 57.3); };
  const moves = [['idle', 0, 0, 70], ['run', 0, 1, 100]];
  for (const [name, x, y, n] of moves) {
    window.__moveX = x; window.__moveY = y;
    for (let f = 0; f < n; f++) {
      __step(1 / 30);
      m.root.updateMatrixWorld(true);
      out.push([name, f, 'aimT', m.aim.time.toFixed(2), 'runT', m.loco.run.time.toFixed(2), 'runW', m.loco.run.getEffectiveWeight().toFixed(2), 'hips', yawOf(hips), 'chest', yawOf(chest), 'head', yawOf(head), 'heroYaw', g.hero.yaw.toFixed(2)].join(' '));
    }
  }
  return out;
})()`);
for (const r of rows) console.log(r);
await context.close();
await browser.close();
