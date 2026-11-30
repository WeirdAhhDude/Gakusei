# 学生 Gakusei

A realistic Japanese high-school slice-of-life game for Android. About 60% of it is basketball. This first build is **only the basketball system**. The town, phone, dialogs, story and drama will come later, reusing the base from Mirehollow.

## The mood

- **Japan, high school, grounded.** The two schools in this prototype are 光陽学園 Kōyō Gakuen (you, white and red) and 竜門高校 Ryūmon High (navy and gold). The games are played in a school gym with a JBA/FIBA-style table crew.
- **Realistic, not player-centred.** Teammates have their own personalities ("brains"): a greedy scorer, a hothead, a floor general, a lazy talent, a nervous rookie, a cold pro. They don't exist to please you.
  - They pass to you, or don't, based on the score, their mood, their ego and how much they **trust** you.
  - Ignore an open teammate and you'll hear about it at the timeout ("WHY DIDN'T YOU PASS?! I was WIDE open!").
  - Walk around on defense and the coach benches you.
- **Kuroko-no-Basket flavour, used sparingly.** Adrenaline builds through big plays and can tip a player into **the Zone (ゾーン)**. NPCs can enter it too. Real rules, stamina and fouls stay underneath, but the moments get the anime treatment: slow motion, punch-in zoom, letterbox bars, impact flashes, crowd camera flashes, broken ankles.
- **Fun to handle.** Bodies bump and you can see it. Crossovers wrong-foot defenders (stars over their heads, sometimes they hit the floor). Defenders bite on pump fakes. Blocks swat the ball across the gym.
- **Pixel art, high-school players.**
  - Each character is **one line of data**: skin tone, hair colour, hair style (short, spiky, neat, buzz, long, bowl, mohawk, bun), eye colour and an optional headband. The eye colour is also the colour of their Zone aura.
  - The body is a cheap paper-doll rig. Heads and jerseys are small cached pixel images; arms and legs are drawn live from a few numbers per pose. A dribble is an arm sway following the ball, crossing hand to hand on every bounce, not a hand-drawn animation, so a new character needs no new animation work.
  - A real wooden floor, painted keys, high windows, banners, benches, the scorer's table and packed stands.

## The view

Portrait. The court runs up the screen, seen from behind your own basket: **the hoop you attack is at the top**, yours is at the bottom and drawn see-through so it never hides the play when you defend. Each teammate has a **colour dot** over their head that matches their name chip at the bottom, so you know who's who without reading.

**Rings on the floor:**
- **Yellow:** you.
- **On whoever has the ball:**
  - white when he's holding it;
  - **blue** when he's dribbling (open to a steal);
  - **red** during a crossover's untouchable window;
  - **green** when he's gathered to shoot.
- **Red glow:** a handler (or you) standing inside an opponent's steal cone or defensive stance field glows red, and so does the rim of his ring.

The camera is alive. It always breathes a little and sways harder and rolls into turns when you sprint, with wind streaks rushing past. It punches in on bursts and crossovers, and hits much harder on broken ankles.

**1v1, 2v2 and 3v3 are played on half court**, FIBA 3x3 style: 12-second shot clock, a check ball at the top of the arc after a basket or a dead ball, and after a defensive rebound or steal the ball has to be **cleared behind the arc** before it can score. A basket that wasn't cleared doesn't count. Scoring stays 2/3 points; official 3x3 uses 1/2.

## How to play (touch, portrait)

| Control | What it does |
|---|---|
| **Joystick** (bottom-left, floating) | Move. Push it **all the way** to sprint. Sprinting and rushing eat stamina hard. |
| **SHOOT** (hold → release) | The 2K way. Hold and you pick up the ball, **pulse white** (everyone can see you're stopping), and a bar fills next to you. **Let go in the green.** Green is a big boost; early or late hurts. Shooters and open looks get more green. Running at the rim gives a **layup** or dunk with a faster bar, and those can be blocked. |
| Contest cone | While you hold the ball a **white cone** points from you to the rim. Every defender standing in it makes the shot harder, based on how close he is and his defence, block and height, more if he's in the air. The cone turns red when it's crowded. On defense, get into the shooter's cone. |
| **Pump fake** | Hold SHOOT **past half a second**: you keep the ball up (HOLD) and releasing does nothing. Then press SHOOT again to start a fresh shot (hold → release in the green), walk to take your **2 steps** (a third is a **travel**), or tap a teammate's name to pass right away. You can fake again and again, but you can still get stripped. Impatient defenders jump at it and land wrong-footed. |
| **Pass** | Tap a teammate's **name** at the bottom. His chip lights up in his colour and SHOOT becomes **PASS**. Hold longer for a harder, further pass (full power in 0.6 s); the white tick on the bar is "just right". Too soft and it floats, dies short or gets picked off (better defenders read it). A bullet from close range can bounce off weak hands. Tap the name again to cancel. |
| **DRIBBLE** (hold → release) | Hold: dribble in place for as long as you like. It barely costs stamina, but it is easier to steal. A 90° cone shows your aim; drag on the button or use the joystick. Release: a quick move you can **bend with the stick**, with a moment where nobody can steal it. Done sharply in front of a defender, it can wrong-foot him or break his ankles. |
| **JUMP** (without the ball) | Press: you jump **where the left stick points** (straight up if it's centred). Jumps are quick off the floor, hang at the top and drop. Off a RUSH the jump is faster and a touch higher. Use it to block, contest and rebound. Chase-down blocks from behind on layups work. Jumping at a pump fake gets you wrong-footed. Blocks **swat** the ball away. |
| **STEAL** (on defense) | Hold, aim the cone, release: you lunge at the ball. A clean steal is yours; a poke knocks it loose, and it only counts as a steal if your team comes up with it. Reaching through the body is a foul, and reaching at a crossover leaves you staggered. |
| **RUSH** | A short, explosive burst you can **steer**. Running into a defender who's in front of you slows you down; rush through him instead and he gets rocked. **On defense:** press RUSH right after your man bursts and you follow his line a step further back, between him and the rim, then you're automatically in your stance for half a second. |
| **DEFEND / SCREEN / SHIELD** (hold) | On defense: a stance with arms out. You move slower, but you contest passes and draw charges if you're set. On offense: **set a screen**. Standing still is legal; moving into the defender is a **moving screen** foul, and contact can knock players down. With the ball: shield it. |
| **📣 Calls** | "Ball!", "Screen me!", "Iso!", "Shoot it!", "D up!", "Switch!", "Help!", "Slow down!", "Push it!". Teammates may or may not listen. |
| **Ⓐ Team talk** | Freezes the game. Type anything ("CMON DEFENCE", "give me the ball", "slow it down"). Each teammate answers in character and either follows the matching tactic or refuses ("Shut up and play."). |
| **TIMEOUT** | Each team gets 2. The other coach calls theirs during your runs and in close finishes. The huddle shows a game review in your teammates' own words, a substitutions panel and team tactics. |

Keyboard (for testing on a computer): WASD + Shift, J shoot/pass/jump, K dribble/steal, L rush, Space defend, 1–4 pick a teammate, Q calls, T talk, P pause.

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
- **Modes:** 4v4 and 5v5 on the full court. 1v1, 2v2 and 3v3 on half court with FIBA 3x3-style rules (see *The view*).
- **Fewer whistles:** the refs let incidental contact go. Bumps, staggers and even falls happen without a foul unless it's clear.
- **Out of bounds:** a ball handler doesn't step out by accident any more; the edge of the court holds you. Loose balls, deflections and swats can still go out.

## Systems

- **Two breaths** (both full at tip-off).
  - **1st breath** (cyan) is for quick actions. Sprints, rushes, jumps, steals and dribble moves drain it fast. Walking or standing brings it back fast.
  - **2nd breath** (green) is the whole match. Everything you do takes a little; it drains faster when your 1st breath is low. It creeps back only slowly, even with a full 1st breath. The bench and timeouts help.
  - Success lifts the 2nd breath a little (makes, assists, steals, blocks, crossovers that drop someone). Failure costs it (misses, turnovers, getting stripped).
  - An empty 1st breath means no sprint or rush. A low 2nd breath means slower feet and worse shots. Both low, you crawl.
  - Hurting yourself is more likely when the **2nd** breath is low; at 0 you can **cramp**.
  - If you stand around or refuse to get back on defense, the coach **benches you for being lazy**, and teammates' trust drops.
- **Adrenaline** (the bar on the right).
  - It fills with makes, assists, blocks, steals, crossovers and big moments.
  - The higher it is, the slower it fades. **Once it maxes out it stays maxed for the rest of the game**, and the bar then shows your progress toward your trigger.
- **The Zone (ゾーン).** Max adrenaline + your **play style's trigger**. Players can have more than one style; aware players play toward their own trigger once their adrenaline is high.

  | Style | Trigger |
  |---|---|
  | **The Ace** | Score over 60% of the team's points |
  | **The Defender** | Three blocks or steals in a row without fouling |
  | **The Playmaker** | Three assists in a row without a turnover |
  | **The Emperor** | Drop two different defenders with dribble moves in the same possession, then score or assist right away |

  - **You** are a Defender and a Playmaker for now. The main cast will pick theirs.
  - In the Zone, everything is better:
    - all ratings go up;
    - steal and defensive fields get wider;
    - shots are more accurate;
    - rushes and crossovers go further, with longer untouchable windows and more broken ankles.
  - Two neon streaks trail off your eyes, and your aura is your eye colour.
  - The Zone hands your 2nd breath +50% (it can overflow, shown in gold). Your 1st breath barely moves, but the 2nd burns even standing still. Under 30% the Zone weakens; under 10% you fall out.
  - NPCs know: teammates feed the player in the Zone, and the other team doubles him.
  - **Z** (next to Ⓐ) is a test button that drops you into the Zone.
- **Duels (QTE).** When you're dribbling into a set defender, or you're in your stance on a dribbler, there's a 20% chance the moment becomes a duel.
  - The game freezes and his portrait slides in. Sometimes a few lines get exchanged ("What you think you gonna do?"), sometimes just "…".
  - Then you race him in a quick minigame:
    - **Memory:** find the four matching cards.
    - **Mental math:** first to the answer.
    - **Light pads:** follow the pattern; the first to lose track loses.
    - **Stroop:** tap the ink colour, not the word.
    - **Tap circles:** osu-style.
  - How strong he is sets his speed.
  - The winner bursts out of it; the loser is frozen and slowed for a beat.
- **Radar (4 stats).** Every player has a radar chart; see *Players* in the pause menu.
  - **Shoot:** shot and pass accuracy.
  - **Speed:** feet, rush and vertical jump.
  - **Defence:** steal, defend and block windows.
  - **Handle:** crossover windows and distance, rush with the ball, pass speed.

  Each stat also makes its own moves cheaper on your breath. Set yours on the title screen with a 290-point budget.
- **Ratings.** Every player has ratings for shooting (three, mid, finish, dunk, FT), playmaking, handling, speed, stamina, strength, jump, perimeter and interior D, steal, block, rebound, IQ and height. **You** start solid but not great, in the high 60s.
- **Brains.** Each NPC runs on a personality: greed, discipline, aggression, hustle, composure, IQ, ego and temper. These decide:
  - when they shoot or pass, and whether they listen to calls and team talk;
  - whether they hustle back on defense;
  - how they handle pressure in the last seconds;
  - what they say at timeouts and after the game.
- **NPCs use the same moves as you.** They gather and pulse white, pump fake, pass, lob, dribble-move, rush (and rush-follow on defense), steal, jump, set screens, call for the ball, foul, get tired and cramp.
- **Contact, staggers and knocks.**
  - Bumps jolt both players.
  - A handler running into a defender in front of him gets slowed.
  - Hard collisions stagger both. A stagger shows stars over the head and slows you for a moment, and sometimes you trip.
  - A trip can rarely turn into a **tweaked ankle**: slower for a while, and the coach subs you out.
- **Cinematics:** dunks, blocks, broken ankles, buzzer beaters, clutch baskets, steals, perfect releases and the Zone get a short hitstop, slow motion, a punch-in zoom, letterbox bars, an impact flash and camera flashes in the stands.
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
  - your last 50 games: mode, score, your stat line, the open teammates you ignored, and the game's **scenario codes**.
- **Scenario codes** (`memo` in each career entry) are a compact record of what happened between two people: `ANK` broke his ankles, `BLK` blocked him, `STL`/`INT` stole from him, `DUEL`/`DW`/`DL` duelled and won or lost, `ZON` entered the Zone. Each has the clock and score. The future AI layer reads these and decides what they *mean* for those characters (a grudge, respect, rivalry), from many combinations rather than one hard-coded story.

  Later, the story layer will read these, so a teammate you froze out in a game can bring it up in the hallway.

## Planned: the AI brain layer (keeping OpenRouter costs low)

Nothing in this build calls an AI model. **It uses zero credits.** Every brain, tactic and reaction is premade data plus conditional patterns (`js/data.js` → `BRAIN_PRESETS`, `TACTICS`; `js/ai.js`). That data is exactly what a later AI layer will choose from:

1. **Before a game:** one cheap call picks or nudges each *met* character's brain preset, the opponents' style and the coach's game plan from their story memory.
2. **During a game:** one small call **at most every ~30 s of play**, or only at timeouts. It sends a compact game summary and returns small changes to the brain, tactic and mood. It never controls players directly; the simulation does that at 60 Hz.
3. **Ⓐ team talk and calls:** the keyword patterns stay as the free default. Optionally, one short call interprets free text, mapped onto existing tactics, with personalities deciding whether to obey.
4. **Most NPCs stay "brainless":** realistic conditional patterns, no AI calls, until you actually meet them in the story.
5. Character creation will reuse Mirehollow's AI autofill.

## Music

Put the songs in `app/src/main/assets/web/music/` and list them in `music/playlist.js`:

```js
window.GK_PLAYLIST = { tracks: ['song1.mp3', 'song2.mp3'], zone: 'zone.mp3' };
```

- `tracks` play shuffled, on a loop, during your matches.
- `zone` plays only while you're in the Zone.
- Music gets quieter during duels, dialogs and menus.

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
| `js/court.js` | The gym (portrait): floor, lines, banners, benches, stands, and the hoops |
| `js/sprites.js` | The character rig: species heads, jerseys, live limbs and tails, poses, plus the ball |
| `js/game.js` | Also the renderer: camera, depth sorting, rings, cones, meters, cinematics; the Zone triggers and scenario codes |
| `js/qte.js` | Duels: the dialog intro and the five minigames |
| `js/music.js`, `music/playlist.js` | Match music: shuffled playlist, a Zone track, ducking. Put songs in `web/music/` and list them in `playlist.js` |
| `js/input.js`, `js/hud.js` | Touch controls, HUD, menus, huddle, box score, logs |
| `js/audio.js` | Synthesized sound effects (no audio files) |
