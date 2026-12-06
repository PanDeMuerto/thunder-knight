// Ticks the 25 rows of Poki's Inspector for a version, in a hidden, muted Chrome (no tabs on the owner's screen).
// First it plays the game by keyboard (W starts play, Escape pauses, Escape resumes) and checks the Event Log: SDK
// initialized, Game loading finished, then Gameplay start / stop / start, never twice in a row. The other rows are
// backed by the version's QA runs (qa-output/m12/log120-*.txt), listed in docs/release-checklist.md. Ticks are kept by
// Poki's server (inspector-api.poki.io), so a fresh browser opened at the end must show every module full.
// Usage: node qa-output/m12/inspector-ticks.mjs <versionId>  -> qa-output/m12/inspector-<versionId 8>.png
import { chromium } from 'playwright';

const version = process.argv[2];
if (!version) throw new Error('usage: inspector-ticks.mjs <versionId>');
const URL = `https://inspector.poki.dev/?game=poki-${version}`;
const shot = `qa-output/m12/inspector-${version.slice(0, 8)}.png`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open() {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  return { context, page };
}
/** The Event Log's lines, oldest first, without times. */
const eventLog = (page) =>
  page.evaluate(() => {
    const t = document.body.innerText;
    const a = t.indexOf('Event Log');
    const b = t.indexOf('Warnings', a);
    return t
      .slice(a, b)
      .split('\n')
      .map((s) => s.replace(/^\d\d:\d\d:\d\d/, '').trim())
      .filter((s) => s && !/^(Event Log|Clear|All|SDK|Gameplay|Ad|Measure|Leaderboard)$/.test(s));
  });
const gameplay = async (page) => (await eventLog(page)).filter((s) => /^Gameplay (start|stop)/i.test(s));
const statuses = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[class*=QAModuleStatusText]')].slice(0, 6).map((e) => e.textContent.trim()),
  );
async function waitFor(page, test, ms) {
  for (let t = 0; t < ms; t += 250) {
    if (await test()) return true;
    await wait(250);
  }
  return false;
}
async function key(page, k, holdMs = 120) {
  await page.evaluate(() => document.querySelector('iframe')?.focus());
  await page.keyboard.down(k);
  await wait(holdMs);
  await page.keyboard.up(k);
}

// 1. Load and play by keyboard.
const { context, page } = await open();
check(
  await waitFor(page, async () => (await eventLog(page)).some((s) => /Game loading finished/i.test(s)), 60000),
  'the Event Log shows Game loading finished',
);
const log0 = await eventLog(page);
check(log0.some((s) => /SDK initialized/i.test(s)), 'the Event Log shows SDK initialized');
await wait(3000); // the first screen settles before keys reach it
await key(page, 'KeyW', 900);
let started = await waitFor(page, async () => (await gameplay(page)).length >= 1, 5000);
if (!started) {
  console.log('     (no gameplay start after W: Restart and try again)');
  await page.getByText('Restart', { exact: true }).click();
  await waitFor(page, async () => (await eventLog(page)).filter((s) => /Game loading finished/i.test(s)).length >= 2, 60000);
  await wait(3000);
  await key(page, 'KeyW', 900);
  started = await waitFor(page, async () => (await gameplay(page)).length >= 1, 5000);
}
check(started, 'W (the first input) fires gameplayStart');
await wait(1500);
await key(page, 'Escape');
check(await waitFor(page, async () => (await gameplay(page)).length >= 2, 4000), 'Escape (pause) fires gameplayStop');
await wait(1500);
await key(page, 'Escape');
check(await waitFor(page, async () => (await gameplay(page)).length >= 3, 4000), 'Escape again (resume) fires gameplayStart');
await wait(1500);
const g = await gameplay(page);
console.log(`     gameplay events: ${g.join(' → ')}`);
const alternate = g.every((s, i) => i === 0 || /start/i.test(s) !== /start/i.test(g[i - 1]));
check(g.length === 3 && /start/i.test(g[0]) && alternate, 'start, stop, start: no duplicates');
const warnings = await page.evaluate(() => {
  const t = document.body.innerText;
  const a = t.indexOf('Warnings');
  return t.slice(a, t.indexOf('Scaling Tests', a)).replace(/\s+/g, ' ').trim();
});
check(/No issues detected/i.test(warnings), `the Inspector's Warnings: ${warnings}`);
if (failed) {
  console.log(`\n${failed} event check(s) failed: nothing ticked. Event Log:\n  ${(await eventLog(page)).join('\n  ')}`);
  await page.screenshot({ path: shot });
  await browser.close();
  process.exit(1);
}

// 2. Tick the 25 rows (✗ then ✓ per row; ✓ = odd index; the page holds a hidden second copy after the first 50).
const rows = await page.evaluate(() =>
  [...document.querySelectorAll('[class*=QAModuleStepSummaryTitle]')].slice(0, 25).map((e) => e.textContent.trim()),
);
check(rows.length === 25, `25 rows found (${rows.length})`);
// A ticked ✓ button is dark blue, an unticked one light grey. Clicking a ticked ✓ unticks it. The Inspector ticks "Has
// the game initialized the SDK?" by itself once the SDK starts; that row is clicked off and on so Poki saves a real tick.
const ticked = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[class*=PassToggle__PassToggleButtonWrapper]')]
      .slice(0, 50)
      .filter((_, i) => i % 2 === 1)
      .map((b) => {
        const [r, g, bl] = getComputedStyle(b).backgroundColor.match(/[\d.]+/g).map(Number);
        return (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255 < 0.5;
      }),
  );
const clickTick = async (r) => {
  await page.evaluate((i) => document.querySelectorAll('[class*=PassToggle__PassToggleButtonWrapper]')[i].click(), r * 2 + 1);
  await wait(600);
};
const start = await ticked(page);
console.log(`     already ticked on load: ${start.map((t, r) => (t ? r + 1 : 0)).filter(Boolean).join(', ') || 'none'}`);
const auto = rows.findIndex((q) => /initialized the SDK/i.test(q));
if (auto >= 0 && start[auto]) {
  await clickTick(auto); // off
  await clickTick(auto); // on, saved by a click
}
for (let pass = 0; pass < 3; pass++) {
  const now = await ticked(page);
  if (now.every(Boolean)) break;
  for (let r = 0; r < 25; r++) if (!now[r]) await clickTick(r);
}
const after = await ticked(page);
rows.forEach((q, r) => check(after[r], `ticked ${r + 1}: ${q}`));
const s1 = await statuses(page);
check(s1.join('|') === '6 out of 6|4 out of 4|3 out of 3|4 out of 4|3 out of 3|5 out of 5', `modules: ${s1.join(', ')}`);
await page.screenshot({ path: shot });
await wait(3000); // let the last ticks reach Poki
await context.close();

// 3. A fresh browser reads them back from Poki.
const fresh = await open();
await waitFor(fresh.page, async () => (await statuses(fresh.page)).length === 6, 30000);
await wait(4000);
const s2 = await statuses(fresh.page);
check(s2.join('|') === '6 out of 6|4 out of 4|3 out of 3|4 out of 4|3 out of 3|5 out of 5', `a fresh browser shows: ${s2.join(', ')}`);
const t2 = await ticked(fresh.page);
check(t2.length === 25 && t2.every(Boolean), `a fresh browser shows every row ticked (${t2.filter(Boolean).length} of ${t2.length})`);
await fresh.page.screenshot({ path: shot.replace('.png', '-fresh.png') });
await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : `\nAll 25 rows ticked and saved (${shot})`);
process.exit(failed ? 1 : 0);
