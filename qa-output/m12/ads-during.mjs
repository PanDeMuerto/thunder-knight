// During an ad (1.2.0, for the Inspector's Ad Implementation rows): the game's sound is silenced, the mouse is free,
// input is off, and keys pressed meanwhile (Space, Enter, W, G, Escape) change nothing; afterwards sound and input come
// back. Checked for the interstitial on the 4th battle's card and for a rewarded ad (×2 gold).
// Usage: node qa-output/m12/ads-during.mjs  (needs `npm run dev`)
import { launch } from '../../tools/qa/stepper.mjs';
import { fakePointerLock } from '../../tools/qa/fake-lock.mjs';

const browser = await launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
await page.addInitScript(fakePointerLock);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};
await page.goto('http://localhost:5180/?nodev');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => window.__game?.battle, null, { timeout: 60000 });
await page.waitForTimeout(400);
await page.mouse.click(640, 400);
await page.waitForTimeout(200);
await page.evaluate(() => {
  window.__win = (g, id) => {
    for (const k of ['b1', 'move:desktop', 'aim:desktop', 'grenade:desktop', 'army', 'hero']) if (!g.state.seenLessons.includes(k)) g.state.seenLessons.push(k);
    g.startBattle(id, 99);
    g.devAdvance(3);
    for (let n = 0; n < 80 && g.battle && g.battle.phase === 'wave'; n++) {
      g.devAdvance(0.5);
      const b = g.crowd.bodies;
      for (let i = 0; i < b.count; i++) if (b.alive[i]) g.crowd.sim.damage(i, 9999, 0, 1);
    }
    g.devAdvance(3);
  };
});
const during = () =>
  page.evaluate(() => {
    const g = window.__game;
    return { mode: g.mode, quiet: g.audio.silenced, lock: document.pointerLockElement !== null, input: g.input.enabled, screen: g.screen, paused: g.pause.open };
  });
const press = async (selector) => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const mash = async () => {
  for (const key of ['Space', 'Enter', 'KeyW', 'KeyG', 'Escape']) await page.keyboard.press(key);
};

// The interstitial: the 4th battle finished since the last one.
await page.evaluate(() => (window.__game.battlesSinceAd = 3));
await page.evaluate(() => window.__win(window.__game, 2));
await press('.card-result .btn-main');
await page.waitForTimeout(250);
let s = await during();
check(s.mode === 'busy' && s.quiet > 0 && !s.lock && !s.input, `interstitial: sound silenced, mouse free, input off (${JSON.stringify(s)})`);
await mash();
s = await during();
check(s.mode === 'busy' && !s.paused && s.screen === 'battle' && s.quiet > 0, `interstitial: Space, Enter, W, G and Escape change nothing (${JSON.stringify(s)})`);
await page.waitForTimeout(1200);
s = await during();
check(s.mode === 'play' && s.quiet === 0 && s.screen === 'map', `interstitial: afterwards the map, sound back (${JSON.stringify(s)})`);

// A rewarded ad: ×2 gold on a victory card.
await page.evaluate(() => window.__win(window.__game, 2));
await press('.card-result .btn-reward');
await page.waitForTimeout(250);
s = await during();
check(s.mode === 'busy' && s.quiet > 0 && !s.lock && !s.input, `rewarded: sound silenced, mouse free, input off (${JSON.stringify(s)})`);
await mash();
s = await during();
check(s.mode === 'busy' && !s.paused, `rewarded: keys change nothing (${JSON.stringify(s)})`);
await page.waitForTimeout(1500);
s = await during();
check(s.mode !== 'busy' && s.quiet === 0, `rewarded: afterwards sound back (${JSON.stringify(s)})`);
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await context.close();
await browser.close();
console.log(failed ? `${failed} check(s) failed` : 'All during-ad checks passed');
process.exit(failed ? 1 : 0);
