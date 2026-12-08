# Poki results and playtime proposals

## 1.3.0's Player Fit Test (read 8 Dec 2026, through the CLI)

`npx poki player-fit-tests get 92d9a5c2-35c0-41e6-8f57-6cb7aebe0b6f` (categories 77, 3, 66, so comparable with
1.0.0 and 1.1.0): 203 s average (3m 23s) at 475 of 500 gameplays, fps 58.5 average (median 60). All four tests:

| Version | What changed | Audience | Average |
|---|---|---|---|
| 1.0.0 | the release | categories | **4m 17s** |
| 1.1.0 | walk to a pad, ads every 4 battles, looks for Battles 1–5, run fix | categories | 3m 52s |
| 1.2.0 | 1.0.0 + run fix, walk to the flag, ads every 4 battles | everyone | 3m 11s |
| 1.3.0 | 1.2.0 + skies, seasons, woods, varied soldiers | categories | 3m 23s |

The owner went back to 1.0.0's game (1.4.0, 8 Dec) as the base to iterate on.

## 1.2.0's Player Fit Test (read 7 Dec 2026, through the CLI)

`npx poki player-fit-tests get f4d813e8-1c4b-4944-87eb-0230569c3ccb`: 191 s average (3m 11s), median 90 s, fps 57
average. Shares of the 500 gameplays, against the two earlier tests:

| Played | 1.0.0 | 1.1.0 | 1.2.0 |
|---|---|---|---|
| under 30 s | 9% | 12% | 11% |
| under 1 min | 27% | 29% | 30% |
| under 2 min | 53% | 57% | 61% |
| 3 min or more | 36% | 31% | 27% |
| 5 min or more | 24% | 22% | 16% |
| 10 min or more | 11% | 9% | 6% |

Not a fair comparison: 1.2.0's test was started through the CLI without categories, so it went to Poki's general
audience, while 1.0.0's and 1.1.0's went to players of the game's categories (77, 3, 66: Shooting, Action,
Strategy). The owner chose not to re-run it; the next test (1.3.0) passes the categories.

## 1.0.0 against 1.1.0, and hypotheses (read 6 Dec 2026)

Read from Poki for Developers through the owner's Chrome: both Player Fit Tests, the Game Events funnel filtered by
version and by device, and the 11 playtest recordings of 1.1.0. 1.1.0 did worse, so the owner went back to 1.0.0;
1.2.0 is 1.0.0 with the run fix, the flag (reworked from what these numbers show) and an interstitial every 4 battles.

### Player Fit Tests (500 gameplays each, any device, both orientations)

| Played | 1.0.0 (23 Nov) | 1.1.0 (25 Nov) |
|---|---|---|
| average | **4m 17s** | **3m 52s** |
| under 1 min | 136 | 146 |
| 1–2 min | 131 | 141 |
| 2–3 min | 54 | 59 |
| 3–4 min | 35 | 28 |
| 4–5 min | 25 | 15 |
| 5 min or more | 119 | 111 |
| 3 min or more | 35.8% | 30.8% |

### The funnel (Game Events; share of loads; "left" = left the game during that step)

| | 1.0.0 | 1.1.0 |
|---|---|---|
| loads | 596 | 611 |
| Battle 1 won | 41% | 29% |
| "Go to the truck": left | 20% | 26% |
| the next wave (Next wave button / walk to the flag): left | **1.7%** | **14%** |
| reached the map after Battle 1 | 39% | 28% |
| started Battle 2 | 37% | 27% |
| started Battle 3 | 26% | 17% |
| started Battle 4 | 16% | 8.7% |
| started Battle 5 | 8.9% | 4.9% |
| started Battle 6 | 5.4% | 2.5% |

By device (phones are three quarters of Poki's test traffic):

| | phones 1.0.0 | phones 1.1.0 | computers 1.0.0 | computers 1.1.0 |
|---|---|---|---|---|
| loads | 456 | 409 | 73 | 116 |
| Battle 1 won | 38% | 25% | 45% | 36% |
| "Go to the truck": left | 22% | 28% | 10% | 26% |
| the next wave: left | **1.9%** | **17%** | 0% | 4.2% |
| Battle 2's army lesson: left | 18% | 18% | – | – |

### The 1.1.0 recordings

11 sessions, none longer than 3m 06s (1.0.0's 10 had 42 min, 9 min, 5 min, 4 min). On phones: a player walked up to
the banner and stood in the allied line for over a minute while the Baron's army waited on the horizon (Battle 1's first
wave waits until the scout is shot, and they never found him); a player fought wave 1, wandered off the field, found
the truck after 20 s and left in the shop; a player went to the truck, walked back up to the flagpole and stood beside
it for 15 s with nothing happening (1.1.0's start pad was 4 m in front of the pole), then left.

### Hypotheses (most likely first)

1. **1.1.0's walk to the flag is what lost the players.** The step that changed (the next wave) went from 2% to 17% of
   phone players leaving, and Battle 1 wins fell from 38% to 25% on phones; on computers the same step lost 4%. Players
   took "go to the flag" to mean the flagpole, while the trigger was a small pad 4 m in front of it. *1.2.0's answer:*
   the whole ring round the pole starts the wave, with a gold marker over the flag. *Check:* the next Player Fit Test's
   "nextwave" step on phones should lose under 3%.
2. **On phones, every required walk is an exit.** "Go to the truck" loses 22–28% of phone players against 10% on a
   computer (1.0.0), the largest single drop in the game. *Test:* Rosie's truck nearer the banner, or Rosie driving up
   to the hero for Battle 1's first purchase, or the camera turning to the truck as the break begins.
3. **The flag adds a walk to every break, not just Battle 1's.** 1.1.0 kept fewer players at every later battle (Battle
   4: 16% → 8.7%), beyond what Battle 1 explains. *Test:* compare 1.2.0's battle-by-battle numbers with 1.0.0's; if they
   still fall, keep the flag as the quick way but let the next wave start by itself after some seconds of a break.
4. **Phone players can't find the first enemy.** A quarter never complete Battle 1's Move step, and the recordings show
   players standing in the allied line while the enemy waits for the scout to be shot. *Test:* the scout walks into
   view in front of the camera, and the mob starts on a timer whatever the player does.
5. **Rosie's army lesson in Battle 2 is a stop:** 18% of phone players leave on it, in both versions. *Test:* fold it
   into the shop visit (the Army tab already open, one line from Rosie), not a separate step.
6. **Battle 3 is a wall:** 19–24% of its tries fail, and a failure tends to end the session. *Test:* ease its fourth
   wave, or offer the Rally more visibly on that defeat.
7. **Part of the 25 s gap is noise.** One test of 500 plays moves by roughly ±20 s; but the funnel changes are large
   and sit on the exact step that changed, so hypothesis 1 holds either way. *Test:* two Player Fit Tests of 1.2.0 the
   same day, or 1.0.0 again as a control.
8. **Portrait phones may suffer most** (the shop's sheet covers the move stick; the field is narrow), but Poki's funnel
   doesn't split by orientation. *Test:* send the orientation as a measure at the start of each battle.
9. **1.1.0's other changes are unlikely causes.** The gap opens in Battle 1 (whose look barely changed) at the step that
   changed; Battles 2–5's new looks were seen by few players. They can come back later as a test of their own.
10. **Interstitials every 4 battles can't be judged from these numbers** (only about 16% of players reach Battle 4, and
    the tests may not serve real ads). Watch ad impressions and playtime after release.

## 1.0.0 in detail (read 25 Nov 2026): what Poki measured

**Player Fit Test** (23 Nov, 500 gameplays, any device, both orientations): **passed**, average playtime **4m 17s**
(the bar is 3 minutes, with 25% of players at 3 minutes or more). How long players stayed (read off the chart, about):

| Played | Share |
|---|---|
| under 1 min | 27% |
| 1–2 min | 26% |
| 2–3 min | 11% |
| 3–4 min | 7% |
| 4–5 min | 5% |
| 5 min or more | 24% |

So the average is carried by the quarter who stay 5+ minutes; **about half leave inside two minutes**, still in
Battle 1.

**Game Events** (the game's own `measure` funnel, 596 loads in the test):

| Step | Players | Share of loads | Note |
|---|---|---|---|
| loaded | 596 | 100% | 3.7% left while loading |
| Battle 1 starts, Move lesson | 570 | 96% | Move completed by only 75% |
| Aim lesson (the scout) | 430 | 72% | |
| the mob | 422 | 71% | 8.3% left here |
| **Go to the truck** | 382 | 64% | **20% left on this step** |
| Buy | 296 | 50% | |
| Battle 1, wave 2 | 252 | 42% | |
| the map after Battle 1 | 230 | 39% | |
| Battle 2 | 220 | 37% | |
| Battle 2's army lesson | 173 | 29% | 14% left on it |
| Battle 3 | 153 | 26% | **24% of tries failed**; wave 3 → 4 lost a quarter (132 → 100) |
| Battle 4 | 94 | 16% | |
| Battle 5 (Sir Grudge) | 53 | 9% | |
| Battle 6 | 32 | 5% | |
| Battle 8 | 13 | 2% | |

**Playtest recordings** (10, 23 Nov; the video shows the 3D view only, not the HUD or prompts):

- Phones, 5: 0:08; 0:36 (walked away from the flag, turned to face the back hedge, the camera sank to the grass, left);
  1:35 (walked through the allies and off to the field's edge, never found the fight while the enemy line waited, left);
  1:37 with **0 plays** (tapped all over the screen for 97 s; the hero never moved or turned and gameplay never started);
  5:20 (10 plays).
- Computers, 5: 0:16; 0:41 (the camera went through an ally's head; one fight, then left); 4:02 (stood in the allied
  line for about two minutes while the enemy waited far off, then the truck, then wandered); 9:16 (21 plays); 42:41
  (35 plays).

## What it says

1. The first two minutes lose half the players, and phones lose them fastest: they don't know where to go or what to
   do, the camera ends up facing the wrong way, and in one case touch did nothing at all.
2. Battle 1 has long quiet stretches: squads wait for cues far away, so a player who doesn't walk forward waits too.
3. Walks are a leak: "Go to the truck" alone lost a fifth of the players who reached it.
4. Battle 3 is a difficulty spike (a quarter of tries fail, and its fourth wave loses a quarter of the players).
5. Those who get past Battle 2 stay a long time (24% at 5+ minutes, one for 42 minutes): the core loop works.

## Proposals, by expected gain

1. **Find and fix the phone that never started.** 1 of 5 phone recordings shows taps landing but no movement and no
   `gameplayStart`. Test on real Android Chrome and iOS Safari inside Poki's mobile frame; add a `touchstart`
   fallback if pointer events don't arrive; show the move stick's ghost in the lower left from the first frame, so
   players see where to drag.
2. **Start Battle 1 in the action.** Put the hero on the hill at the banner, facing the field, with the scout already
   walking in; drop or shorten the "walk to the ring" step (25% never completed it). Players should shoot something
   within 10 seconds.
3. **Make Battle 1's enemies come on by themselves.** Squads that wait for cues should start their march after a few
   seconds anyway, so nobody stands two minutes in an empty field.
4. **Keep new players pointed at the fight.** During Battles 1–3, a soft arrow toward the nearest enemy group when
   none is on screen, and the camera easing back to face the field when the hero has been turned away for a while
   (the phone recordings show players lost facing the hedge or the grass).
5. **Shorten the break walks.** Move Rosie's truck closer to the banner (it is 16 m away; 8–10 m keeps the walk to
   the truck and back to the flag under 3 seconds each way), or in Battle 1 have Rosie drive up to the hero for the
   first purchase. 1.1.0's walk to the flag makes this more important.
6. **Ease Battle 3's fourth wave** (fewer footmen in its last block, or a few seconds more between blocks) and show
   the Rally offer earlier on a defeat there. A quarter of tries fail and a quarter of players stop at that wave.
7. **Fold Battle 2's army lesson into the shop visit** (14% left on it): one line from Rosie and the Army tab already
   open, not a separate step.
8. **Keep the camera out of the allies:** fade or shrink allies close to the camera (a recording went through an ally's
   head), and on phones start with the camera slightly higher, so the horizon and the enemy always show.
9. **Give the first session a goal on screen:** "Win Battle 3: the SMG" on the map and in the result card, so a player
   on minute 2 knows what the next minute brings.
10. **Bring variety sooner for those who stay:** Last Stand opens after Battle 20 today; a short Last Stand after
    Battle 5 would give the 5-minute players a second mode while they are still keen.
11. **Use a thumbnail that shows the game.** The current icon (a knight on a motorbike, goblins) promises a different
    game; a quarter of players leave within a minute. Poki's playtest uses a mystery thumbnail, so test the in-game
    minigun picture (`release/poki-submission/thumbnail-minigun-1080.png`) against it in the Web Fit test.
12. **Measure the new steps:** add funnel events for "walked to the flag" and for wave starts per battle, and run a new
    Player Fit Test on each change, so the leaks above can be seen moving.
