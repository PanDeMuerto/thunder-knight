// Battles 1-5 mid-wave from the banner's hill (1.1.0's look pass): the armies under each battle's own light, so red
// against blue still reads at a glance. HUD shown, as a player sees it.
// Usage: node qa-output/m12/fields-wave.mjs [screen]  (needs `npm run dev`) -> qa-output/m12/wave-b<n>-<screen>.png
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const screen = process.argv[2] ?? 'd1280';
const browser = await launch();
const { page, context, errors } = await openStepped(browser, screen, 'fields wave');
for (const id of [1, 2, 3, 4, 5]) {
  await page.evaluate(`(() => { const g = window.__game; for (const k of ['b1', 'army', 'hero']) if (!g.state.seenLessons.includes(k)) g.state.seenLessons.push(k);
    g.startBattle(${id}, ${id === 5 ? 2 : 1}); g.devAdvance(3); g.reveal.skip(); g.devAdvance(${id === 5 ? 12 : 16}); g.battleHud.clear(); g.prompt.show(null, false);
    g.hero.place(0.5, -13.5, 0); g.rig.yaw = 0; g.rig.pitch = -0.06; g.rig.snap(g.hero.position, 0, g.stage.portrait); __frames(6, 1 / 30); })()`);
  await page.screenshot({ path: `qa-output/m12/wave-b${id}-${screen}.png` });
  console.log(`wave-b${id}-${screen}.png`);
}
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
await context.close();
await browser.close();
