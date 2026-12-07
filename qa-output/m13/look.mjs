// The look pass (1.3.0), by eye: for each battle, a fighting view from the banner's hill mid-wave (HUD shown, as a
// player sees it) and the empty field from the start by the truck and from the hill looking north, west and east (HUD
// hidden). Two contact sheets: look-<tag>-wave.png (one tile per battle) and look-<tag>-fields.png (a row per battle).
// Usage: node qa-output/m13/look.mjs [tag] [battles, e.g. 1,2,3]  (needs `npm run dev`) -> qa-output/m13/
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const tag = process.argv[2] ?? 'now';
const battles = (process.argv[3] ?? '1,2,3,4,5,6,8,10,11,13,15,16,18,20').split(',').map(Number);
const dir = `qa-output/m13/look-${tag}/`;
rmSync(dir, { recursive: true, force: true });
mkdirSync(`${dir}wave`, { recursive: true });
mkdirSync(`${dir}fields`, { recursive: true });
const browser = await launch();
const { page, context, errors } = await openStepped(browser, 'd1280', 'look');
const views = [
  ['start', 5.5, 0.5, 0.25],
  ['north', 0, -10, 0],
  ['west', 0, -10, Math.PI / 2],
  ['east', 0, -10, -Math.PI / 2],
];
let w = 0;
let f = 0;
for (const id of battles) {
  // Mid-wave: the armies meet in front of the hill.
  await page.evaluate(`(() => { const g = window.__game; for (const k of ['b1', 'army', 'hero', 'swap:desktop']) if (!g.state.seenLessons.includes(k)) g.state.seenLessons.push(k);
    document.querySelector('#ui').style.display = '';
    g.startBattle(${id}, 2); g.devAdvance(3); g.reveal.skip(); g.devAdvance(14); g.battleHud.clear(); g.prompt.show(null, false);
    g.hero.place(0.5, -13.5, 0); g.rig.yaw = 0; g.rig.pitch = -0.06; g.rig.snap(g.hero.position, 0, g.stage.portrait); __frames(6, 1 / 30); })()`);
  await page.screenshot({ path: `${dir}wave/${String(w++).padStart(3, '0')}.png` });
  await page.screenshot({ path: `${dir}wave-b${id}.png` });
  // The empty field.
  await page.evaluate(`(() => { const g = window.__game; document.querySelector('#ui').style.display = 'none';
    g.startBattle(${id}); g.reveal.skip(); __frames(4, 1 / 30); })()`);
  for (const [, x, z, yaw] of views) {
    await page.evaluate(`(() => { const g = window.__game; g.hero.place(${x}, ${z}, ${yaw}); g.rig.yaw = ${yaw}; g.rig.pitch = 0.02; g.rig.snap(g.hero.position, ${yaw}, false); __frames(2, 1 / 30); })()`);
    await page.screenshot({ path: `${dir}fields/${String(f++).padStart(3, '0')}.png` });
  }
  console.log(`battle ${id}`);
}
const cols = Math.min(4, battles.length);
const rows = Math.ceil(battles.length / cols);
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}wave/%03d.png`, '-vf', `scale=480:-1,tile=${cols}x${rows}`, '-frames:v', '1', `qa-output/m13/look-${tag}-wave.png`]);
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}fields/%03d.png`, '-vf', `scale=320:-1,tile=4x${battles.length}`, '-frames:v', '1', `qa-output/m13/look-${tag}-fields.png`]);
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await context.close();
await browser.close();
console.log(`look-${tag}-wave.png, look-${tag}-fields.png`);
