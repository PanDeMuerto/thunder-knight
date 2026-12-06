// Reset progress (1.1.0): a returning player with gold, guns and battles won opens Pause, Settings, Reset progress,
// answers Start over; the page reloads as a new player in Battle 1's script, with the settings kept.
// Usage: node qa-output/m12/reset.mjs  (needs `npm run dev`)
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
await page.waitForFunction(() => window.__game?.battle, null, { timeout: 60000 });
await page.evaluate(() => {
  const g = window.__game;
  g.state.gold = 4321;
  g.state.guns.smg = 2;
  g.state.seenLessons.push('b1');
  g.setSettings({ ...g.settings, music: 0.25 });
  g.save();
});
await page.reload();
await page.waitForFunction(() => window.__game?.state, null, { timeout: 60000 });
check((await page.evaluate(() => window.__game.state.gold)) === 4321, 'a returning player has their gold');
await page.evaluate(() => window.__game.openPause());
await page.click('.card-pause button:has-text("Settings")');
await page.click('.setting-reset');
check(await page.isVisible('.card-pause .card-title:has-text("Start over?")'), 'Reset progress asks first');
await page.click('.card-pause button:has-text("Keep my progress")');
check(await page.isVisible('.card-pause.is-settings'), 'Keep my progress goes back to Settings');
await page.click('.setting-reset');
await Promise.all([page.waitForEvent('load'), page.click('.card-pause button:has-text("Start over")')]);
await page.waitForFunction(() => window.__game?.battle, null, { timeout: 60000 });
const after = await page.evaluate(() => {
  const g = window.__game;
  return { gold: g.state.gold, smg: g.state.guns.smg ?? 0, b1: g.state.seenLessons.includes('b1'), step: g.onboarding.step, battle: g.battle?.id, music: g.settings.music };
});
check(after.gold !== 4321 && after.smg === 0 && !after.b1, `the progress is gone (${JSON.stringify(after)})`);
check(after.battle === 1 && after.step === 'move', 'the game starts again in Battle 1\'s script');
check(after.music === 0.25, 'the settings are kept');
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await context.close();
await browser.close();
console.log(failed ? `${failed} check(s) failed` : 'All reset checks passed');
process.exit(failed ? 1 : 0);
