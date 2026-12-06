// The flag starts the next wave (1.2.0), in pictures and checks: a break in Battle 2 with the hero at the banner (the
// truck arrow, no pad), at the truck (shop open), walked out (the pad, footprints, "Go to the flag", the gold edge
// arrow), on the pad (it fills), and the wave starting. Desktop and a portrait phone.
// Usage: node qa-output/m12/flag.mjs  (needs `npm run dev`) -> qa-output/m12/flag-<screen>-<n>.png
import { launch, openStepped } from '../../tools/qa/stepper.mjs';

const browser = await launch();
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};
for (const screen of ['d1280', 'p390']) {
  const { page, context, errors } = await openStepped(browser, screen, `flag ${screen}`);
  const g = (expr) => page.evaluate(`(() => { const g = window.__game; return ${expr}; })()`);
  const run = (code) => page.evaluate(`(() => { const g = window.__game; ${code} })()`);
  const shot = (n) => page.screenshot({ path: `qa-output/m12/flag-${screen}-${n}.png` });
  // A returning player's Battle 2, cleared to its first break, the hero at the banner.
  await run(`g.state.seenLessons.push('b1', 'move:desktop', 'aim:desktop', 'move:touch', 'aim:touch', 'grenade:desktop', 'grenade:touch', 'army', 'hero');
    g.startBattle(2); g.devAdvance(3);
    for (let n = 0; n < 80 && g.battle.phase === 'wave'; n++) { g.devAdvance(0.5); const b = g.crowd.bodies; for (let i = 0; i < b.count; i++) if (b.alive[i]) g.crowd.sim.damage(i, 9999, 0, 1); }
    g.hero.place(0.4, -10.2, 0); g.rig.snap(g.hero.position, 0, g.stage.portrait); __frames(1, 1 / 30);`);
  // The break began elsewhere (the clearing loop moved nothing): start it again with the hero standing on the flag.
  await run(`g.onPhase('break'); __frames(20, 1 / 30);`);
  check((await g('g.battle.phase')) === 'break', `${screen}: Battle 2 reaches a break`);
  check((await g('g.flag.armed')) === false, `${screen}: a hero already on the flag doesn't arm it`);
  await run(`__frames(60, 1 / 30);`);
  check((await g('g.battle.phase')) === 'break', `${screen}: standing on the flag from the start doesn't start the wave`);
  check(!(await page.isVisible('.hud-guide')), `${screen}: no "Go to the flag" yet (the truck comes first)`);
  await shot(1);
  // To the truck: the shop opens.
  await run(`g.hero.place(7, 2.2, 0.8); g.rig.snap(g.hero.position, 0.8, g.stage.portrait); __frames(10, 1 / 30);`);
  check(await g('g.shop.isOpen'), `${screen}: walking into Rosie's ring opens the shop`);
  check(await g('g.flag.armed'), `${screen}: the flag is armed once the hero is clear of it`);
  await shot(2);
  // Out of the shop, facing away from the flag: the way back is shown.
  await run(`g.hero.place(9, 8, Math.PI); g.rig.snap(g.hero.position, Math.PI, g.stage.portrait); __frames(15, 1 / 30);`);
  check(!(await g('g.shop.isOpen')), `${screen}: walking out closes the shop`);
  check(await page.isVisible('.hud-guide'), `${screen}: "Go to the flag" shows after the shop`);
  check(await page.isVisible('.edge-arrow[data-kind="flag"]:not(.is-hidden)'), `${screen}: a gold arrow at the edge points to the flag behind`);
  check((await g('g.markers.dots.count')) > 0, `${screen}: footprints lead to the flag`);
  await shot(3);
  // From beside the truck, facing the flag: its ring and the gold marker over it (1.2.0).
  await run(`g.hero.place(2, 8, 0); const yaw = Math.atan2(-(0 - 2), -(-12 - 8)); g.rig.snap(g.hero.position, yaw, g.stage.portrait); g.rig.yaw = yaw; g.rig.pitch = 0.08; __frames(6, 1 / 30);`);
  check(await g('g.markers.beacon.visible'), `${screen}: a gold marker bobs over the flag while the game leads there`);
  await shot(6);
  // Facing the flag, halfway there.
  await run(`g.hero.place(3, -1, 0.2); g.rig.snap(g.hero.position, 0.25, g.stage.portrait); __frames(10, 1 / 30);`);
  await shot(4);
  // On the pad: it fills, then the wave starts.
  await run(`g.hero.place(0, -9.6, 0); g.rig.snap(g.hero.position, 0, g.stage.portrait); __frames(7, 1 / 30);`);
  check((await g('g.battle.phase')) === 'break' && (await g('g.flag.held')) > 0, `${screen}: on the pad it fills first`);
  await shot(5);
  await run(`__frames(12, 1 / 30);`);
  check((await g('g.battle.phase')) === 'wave', `${screen}: standing on the flag starts the next wave`);
  check(!(await page.isVisible('.hud-guide')), `${screen}: the label goes when the wave starts`);
  check(errors.length === 0, `${screen}: no page errors ${errors.slice(0, 2).join(' | ')}`);
  await context.close();
}
await browser.close();
console.log(failed ? `${failed} check(s) failed` : 'All flag checks passed');
process.exit(failed ? 1 : 0);
