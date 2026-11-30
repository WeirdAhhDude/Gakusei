# 学生 Gakusei

A realistic Japanese high-school slice-of-life game for Android. About 60% of it is basketball. This first build is **only the basketball system**. The town, phone, dialogs, story and drama will come later, reusing the base from Mirehollow.

## The mood

- **Japan, high school, grounded.** The two schools in this prototype are 光陽学園 Kōyō Gakuen (you, white and red) and 竜門高校 Ryūmon High (navy and gold). The games are played in a school gym with a JBA/FIBA-style table crew.
- **Realistic, not player-centred.** Teammates have their own personalities ("brains"): a greedy scorer, a hothead, a floor general, a lazy talent, a nervous rookie, a cold pro. They don't exist to please you.
  - They pass to you, or don't, based on the score, their mood, their ego and how much they **trust** you.
  - Ignore an open teammate and you'll hear about it at the timeout ("WHY DIDN'T YOU PASS?! I was WIDE open!").
  - Walk around on defense and the coach benches you.
- **Kuroko-no-Basket flavour, used sparingly.** Adrenaline builds through big plays and can tip a player into **the Zone (ゾーン)**. NPCs can enter it too. Everything else stays sober: stamina, fouls, cramps, real rules.
- **Pixel art, not cartoon.**
  - Taller proportions, team jerseys, shadows and floor reflections.
  - A real wooden floor, painted keys, the table crew, benches and an LED scorer's board.
  - Every player uses the same body model. Teams differ only by jersey.

## How to play (touch, landscape)

| Control | What it does |
|---|---|
| **Joystick** (bottom-left, floating) | Move. Push it **all the way** to sprint (drains stamina fast). |
| **SHOOT** (hold → release) | Hold: you pick up the ball and **pulse white** (everyone can see you're stopping). A ring times your release; the top is a perfect release. Release: shoot. Shot strength depends on distance. Running at the rim gives a **layup** or dunk, and those can be blocked. |
| Two steps | While holding SHOOT you may take **2 steps**. A third step is a **travel**. |
| **Pass** | **Hold SHOOT and tap a teammate** (on the court or on a number chip). Every shot can become a pass, and every pass starts like a shot. Passes travel through the air and can be **intercepted**. A long or risky pass is lobbed automatically. |
| **DRIBBLE** (hold → release) | Hold: dribble in place for as long as you like. It barely costs stamina, but it is easier to steal. A 90° cone shows your aim; drag on the button or use the joystick. Release: a quick, weaker burst in that direction with a moment where nobody can steal it. |
| **JUMP** (without the ball) | Hold, aim the cone, release. Use it to block, contest and rebound. Jumping into a shooter is a foul. |
| **STEAL** (on defense) | Hold, aim the cone, release: reach for the ball. Reaching through the body is a foul. |
| **RUSH** | A short, explosive burst. Costs a chunk of stamina. |
| **DEFEND / SCREEN / SHIELD** (hold) | On defense: a stance with arms out. You move slower, but you contest passes and draw charges if you're set. On offense: **set a screen**. Standing still is legal; moving into the defender is a **moving screen** foul, and contact can knock players down. With the ball: shield it. |
| **📣 Calls** | "Ball!", "Screen me!", "Iso!", "Shoot it!", "D up!", "Switch!", "Help!", "Slow down!", "Push it!". Teammates may or may not listen. |
| **Ⓐ Team talk** | Freezes the game. Type anything ("CMON DEFENCE", "give me the ball", "slow it down"). Each teammate answers in character and either follows the matching tactic or refuses ("Shut up and play."). |
| **TIMEOUT** | Each team gets 2. The other coach calls theirs during your runs and in close finishes. The huddle shows a game review in your teammates' own words, a substitutions panel and team tactics. |

Keyboard (for testing on a computer): WASD + Shift, J shoot/jump, K dribble/steal, L rush, Space defend, 1–4 pass (while holding J), Q calls, T talk, P pause.

## Rules implemented (FIBA, which Japanese high-school basketball follows through the JBA)

- **Court:** 28 × 15 m. The 3-point arc is 6.75 m, with straight corner lines 0.9 m from the sidelines. There is a 1.25 m no-charge semicircle, a 4.9 m wide key and the rim at 3.05 m.
- **Shot clock:** 24 s on a new possession. It resets to 14 s after an offensive rebound off the rim, or after a defensive foul in the frontcourt with less than 14 s left.
- **8 seconds** to cross half court. **Backcourt violation**: bringing the ball back over the line once it's in the frontcourt; the centre line counts as backcourt. **3 seconds** in the key. **5 seconds** to inbound.
- **Travelling** (2 steps after gathering), **out of bounds**, **goaltending**.
- **Fouls:**
  - Blocking and charging, with no charge inside the restricted area.
  - Reaching in and moving screens.
  - Shooting fouls, giving 2 or 3 free throws, plus **and-one**.
- **Team fouls:** from the **5th team foul** in a period, every defensive foul gives 2 free throws (the bonus).
- **Personal fouls:** **5 personal fouls** and you're out.
- **Free throws:** a timing ring for you; NPCs shoot by rating and composure.
- **Overtime** if the game is tied.
- **Game length:** 1, 2, 3 or 5 minutes of running clock. The clock stops on whistles, as it does in the last 2 minutes of a FIBA game. Real games are 4 × 10 minutes (FIBA, which Japanese high schools also use; junior high plays 4 × 8).
- **Modes:** 1v1 to 5v5. 1v1 uses check-ball inbounds.

## Systems

- **Stamina** (the green bar).
  - Huge, but sprinting, rushing and jumping eat it quickly.
  - Recovery is slow. It speeds up the longer you rest (walking, standing, the bench, timeouts).
  - Low stamina means slower feet, worse shots and steals against you. Pushing at 0 can give you a **cramp**, which benches you.
  - If you stand around or refuse to get back on defense, the coach **benches you for being lazy**, and teammates' trust drops.
- **Adrenaline** (the orange bar).
  - It fills with makes, blocks, steals, and-ones, crowd noise and close-game pressure.
  - At 100 you can enter **the Zone**: faster, better shooting, harder to strip. The world slows for a moment. It lasts a few seconds of game time, then you're drained.
- **Ratings.** Every player has ratings for shooting (three, mid, finish, dunk, FT), playmaking, handling, speed, stamina, strength, jump, perimeter and interior D, steal, block, rebound, IQ and height. **You** start solid but not great, in the high 60s.
- **Brains.** Each NPC runs on a personality: greed, discipline, aggression, hustle, composure, IQ, ego and temper. These decide:
  - when they shoot or pass, and whether they listen to calls and team talk;
  - whether they hustle back on defense;
  - how they handle pressure in the last seconds;
  - what they say at timeouts and after the game.
- **NPCs use the same moves as you.** They gather and pulse white, pass, lob, dribble-move, rush, steal, jump, set screens, call for the ball, foul, get tired and cramp.
- **Team AI.**
  - Offense: motion, pick & roll, isolation, pound it inside, push the pace, slow down, feed the hot hand.
  - Defense: man-to-man, tight pressure, pack the paint, switch everything.
  - Help defense, switches on screens, transition sprints and boxing out.
  - Auto-substitutions for tired players, and AI timeouts during opponent runs.
- **Trust** between you and each teammate. It changes with assists, turnovers, ignored open teammates, winning and laziness, and it is saved between games. It makes them more or less willing to feed you and listen to you.

## The logs

- **Match log** (pause menu, or the end screen) is the referee's notebook. It lists every basket, foul, violation, steal, block, substitution, timeout and Zone entry, each with the game clock and score.
- **Box score** (end screen) shows per-player points, FG/3P/FT, rebounds, assists, steals, blocks, turnovers and fouls.
- **Teammates' impressions** (end screen): each teammate says one line about how you played, with the trust change next to it (`trust +0.04`). This is what the story side will remember.
- **Saved data**, stored in the app's own storage (`gk_trust`, `gk_career`, `gk_settings`):
  - trust per teammate;
  - your last 50 games: mode, score, your stat line and the open teammates you ignored.

  Later, the story layer will read these, so a teammate you froze out in a game can bring it up in the hallway.

## Planned: the AI brain layer (keeping OpenRouter costs low)

Nothing in this build calls an AI model. **It uses zero credits.** Every brain, tactic and reaction is premade data plus conditional patterns (`js/data.js` → `BRAIN_PRESETS`, `TACTICS`; `js/ai.js`). That data is exactly what a later AI layer will choose from:

1. **Before a game:** one cheap call picks or nudges each *met* character's brain preset, the opponents' style and the coach's game plan from their story memory.
2. **During a game:** one small call **at most every ~30 s of play**, or only at timeouts. It sends a compact game summary and returns small changes to the brain, tactic and mood. It never controls players directly; the simulation does that at 60 Hz.
3. **Ⓐ team talk and calls:** the keyword patterns stay as the free default. Optionally, one short call interprets free text, mapped onto existing tactics, with personalities deciding whether to obey.
4. **Most NPCs stay "brainless":** realistic conditional patterns, no AI calls, until you actually meet them in the story.
5. Character creation will reuse Mirehollow's AI autofill.

## Building

```
./gradlew assembleRelease      # → app/build/outputs/apk/release/app-release.apk
```

The web game lives in `app/src/main/assets/web/` (plain JavaScript with no build step, loaded in an Android WebView). Open `index.html` in a desktop browser to test with the keyboard.

### Code map

| File | What's inside |
|---|---|
| `js/data.js` | FIBA court geometry, teams, players, brain presets, tactics, voice lines |
| `js/entities.js` | Players and the ball: movement, stamina, adrenaline/Zone, all actions, ball flight |
| `js/rules.js` | The referee: clocks, shots and odds, blocks, goaltending, rebounds, fouls, FTs, violations, inbounds |
| `js/ai.js` | Team and player AI: offense, defense, help, calls, team talk |
| `js/game.js` | Match setup, the fixed 60 Hz loop, subs, bench, timeouts, Zone and cramp events |
| `js/court.js`, `js/sprites.js` | Pixel renderer (low-res buffer scaled up), procedural sprites, court, crowd and effects |
| `js/input.js`, `js/hud.js` | Touch controls, HUD, menus, huddle, box score, logs |
| `js/audio.js` | Synthesized sound effects (no audio files) |
