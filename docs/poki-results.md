# Poki results and playtime proposals

Read on 25 Nov 2026 from Poki for Developers (Thunder Knight, version 1.0.0), through the owner's Chrome. The game
itself is 1.1.0 since this read; the numbers are all 1.0.0's.

## What Poki measured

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
