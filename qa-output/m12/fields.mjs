// Battles 1-6 side by side (1.1.0's look pass): for each, the view from the battle's start beside the truck toward the
// banner, and the fighting view from the banner's hill looking north, west and east. HUD hidden, no soldiers moving.
// Usage: node qa-output/m12/fields.mjs [tag]  (needs `npm run dev`) -> qa-output/m12/fields-<tag>.png
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
const tag = process.argv[2] ?? 'now';
const battles = (process.argv[3] ?? '1,2,3,4,5,6').split(',').map(Number);
const dir = `qa-output/m12/fields-${tag}/`;
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const browser = await launch();
const { page, context, errors } = await openStepped(browser, 'd1280', 'fields');
await page.addStyleTag({ content: '#ui { display: none !important; }' });
// [name, hero x, z, yaw]
const views = [
  ['start', 5.5, 0.5, 0.25],
  ['north', 0, -10, 0],
  ['west', 0, -10, Math.PI / 2],
  ['east', 0, -10, -Math.PI / 2],
];
let shotNo = 0;
for (const id of battles) {
  await page.evaluate(`(() => { const g = window.__game; g.state.seenLessons.push('b1'); g.startBattle(${id}); g.reveal.skip(); __frames(4, 1 / 30); })()`);
  for (const [name, x, z, yaw] of views) {
    await page.evaluate(`(() => { const g = window.__game; g.hero.place(${x}, ${z}, ${yaw}); g.rig.yaw = ${yaw}; g.rig.pitch = 0.02; g.rig.snap(g.hero.position, ${yaw}, false); __frames(2, 1 / 30); })()`);
    await page.screenshot({ path: `${dir}${String(shotNo++).padStart(3, '0')}.png` });
  }
  console.log(`battle ${id}`);
}
execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', `${dir}%03d.png`, '-vf', 'scale=320:-1,tile=4x' + battles.length, '-frames:v', '1', `qa-output/m12/fields-${tag}.png`]);
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await context.close();
await browser.close();
console.log(`fields-${tag}.png`);
