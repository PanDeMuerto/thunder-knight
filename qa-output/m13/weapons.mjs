// The crowd's weapons (1.3.0), by eye: a squad seen from the side and from the front at a few metres, in Battle 1
// (peasants: pitchforks, shovels, pickaxes, clubs, hoes, knives), Battle 3 and 4 (footmen: swords, maces, short
// swords), walking and fighting.
// Usage: node qa-output/m13/weapons.mjs  (needs `npm run dev`) -> qa-output/m13/weapons.png
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const dir = 'qa-output/m13/weapons/';
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const browser = await launch();
const { page, context, errors } = await openStepped(browser, 'd1280', 'weapons');
await page.addStyleTag({ content: '#ui { display: none !important; }' });
let n = 0;
for (const [battle, wave, advance] of [
  [1, 1, 9],
  [1, 1, 14],
  [3, 2, 12],
  [4, 2, 14],
]) {
  for (const side of [1, -1]) {
    await page.evaluate(`(() => { const g = window.__game; for (const k of ['b1', 'army', 'hero']) if (!g.state.seenLessons.includes(k)) g.state.seenLessons.push(k);
      g.startBattle(${battle}, ${wave}); g.devAdvance(3); g.reveal.skip(); g.devAdvance(${advance});
      // The enemy squad nearest the banner.
      const b = g.crowd.bodies; const sim = g.crowd.sim; let best = -1; let bd = 1e9;
      for (let i = 0; i < b.count; i++) { if (!b.alive[i] || sim.team[i] !== 0) continue; const d = Math.hypot(b.x[i], b.z[i] + 12); if (d < bd) { bd = d; best = i; } }
      if (best < 0) return;
      const x = b.x[best]; const z = b.z[best];
      // The game's own camera, from the hero (hidden) a few metres to the squad's side.
      const hx = x + ${side} * 3.2; const hz = z + 2.4; const yaw = Math.atan2(-(x - hx), -(z - hz));
      g.hero.place(hx, hz, yaw); g.rig.yaw = yaw; g.rig.pitch = -0.12; g.rig.snap(g.hero.position, yaw, false);
      g.hero.group.visible = false; __frames(2, 1 / 60); g.hero.group.visible = true;
    })()`);
    await page.screenshot({ path: `${dir}${String(n++).padStart(3, '0')}.png`, clip: { x: 240, y: 110, width: 800, height: 500 } });
  }
}
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}%03d.png`, '-vf', 'scale=480:-1,tile=4x2', '-frames:v', '1', 'qa-output/m13/weapons.png']);
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await context.close();
await browser.close();
console.log('weapons.png');

