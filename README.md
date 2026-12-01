# 学生 Gakusei

A realistic Japanese high-school slice-of-life game for Android. About 60% of it is basketball. Since 0.6.0 the life part is **Story mode**: five save slots, one life each as a foreign transfer student at **Seirin High**. Every day starts in your room. From there you go to school, to practice with the whole Seirin basketball club, or out into a city twice the size of Mirehollow. Everyone has a schedule, a personality and a relationship with you. Talking to people can use an AI model through your own OpenRouter key, or offline lines when no key is set. **Quick match** lets you pick any team against any team.

## The mood

- **Japan, high school, grounded.** The two schools in this prototype are 光陽学園 Kōyō Gakuen (you, white and red) and 竜門高校 Ryūmon High (navy and gold). The games are played in a school gym with a JBA/FIBA-style table crew.
- **Realistic, not player-centred.** Teammates have their own personalities ("brains"): a greedy scorer, a hothead, a floor general, a lazy talent, a nervous rookie, a cold pro. They don't exist to please you.
  - They pass to you, or don't, based on the score, their mood, their ego and how much they **trust** you.
  - Ignore an open teammate and you'll hear about it at the timeout ("WHY DIDN'T YOU PASS?! I was WIDE open!").
  - Walk around on defense and the coach benches you.
- **Kuroko-no-Basket flavour, used sparingly.** Adrenaline builds through big plays and can tip a player into **the Zone (ゾーン)**. NPCs can enter it too. Real rules, stamina and fouls stay underneath, but the moments get the anime treatment: slow motion, punch-in zoom, letterbox bars, impact flashes, crowd camera flashes, broken ankles.
- **Fun to handle.** Bodies bump and you can see it. Crossovers wrong-foot defenders (stars over their heads, sometimes they hit the floor). Defenders bite on pump fakes. Blocks swat the ball across the gym.
- **Pixel art, high-school players.**
  - Each character is **one line of data**: skin tone, hair colour, one of 16 hair styles (short, spiky, side part, buzz, long, bowl, mohawk, bun, fluffy like Hinata, spiked-up like Gojo, shaggy bangs like Kaneki, slicked back like Terumi, ponytail, twintails, bob, hime cut), eye colour, an optional headband and glasses.
  - Three outfits: the **match jersey**, the black **gakuran** (stand collar, gold buttons) and the black **sailor uniform** (white collar, red scarf, pleated skirt).
  - Characters **lean** into where they run: barely when walking, hard when sprinting.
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
| **Pass (SHOOT pushed out)** | While holding SHOOT, **push the button out toward a teammate**, toward where he really is on the screen. Little dots in each teammate's colour show those directions around SHOOT. SHOOT turns into **PASS** in his colour and a line shows the pass; let go to throw. **How long you've been holding SHOOT sets the power** (full in 0.5 s). Don't push it out and it's your normal shot. Too soft floats and gets picked off; too hard can be **uncatchable** for a teammate with bad hands (his handle decides). |
| **Pass (tap a name)** | Tap a teammate's **name chip** at the bottom: an instant pass at just the right power. |
| **Fadeaway** | While holding SHOOT, do the DASH swing: you jump the way you swung, leaning hard, and release on the spot. Harder to hit, much harder to block. |
| **DRIBBLE** (hold → release) | Hold: dribble in place for as long as you like. It barely costs stamina, but it is easier to steal. A 90° cone shows your aim; drag on the button or use the joystick. Release: a quick move you can **bend with the stick**, with a moment where nobody can steal it. That untouchable moment has a **cooldown**: 5 s with a poor handle, down to 1 s with an elite one (the button shows the countdown). Done sharply in front of a defender, it can wrong-foot him or break his ankles. |
| **JUMP** (without the ball) | Press: you jump **where the left stick points** (straight up if it's centred). Jumps are quick off the floor, hang at the top and drop. Use it to block, contest and rebound. Chase-down blocks from behind on layups work. Jumping at a pump fake gets you wrong-footed. Blocks **swat** the ball away. A **white glowing circle** on the floor shows where a loose ball or rebound will come down. |
| **RUSH + JUMP** | Shorter than before but **higher**, with a bigger catch window: better for rebounds and blocks. Landing from it can rarely hurt you. |
| **STEAL** (on defense) | **Quick tap:** it goes for the attacker with the ball by itself. **Hold:** the cone grows and the lunge travels further the longer you hold; release to lunge. Over the ball handler: a **green O** = you can strip him right now (and he's in your range), a white O = strippable but too far, a **red X** = he's untouchable (crossover window). A clean steal is yours; a poke knocks it loose. Reaching through the body is a foul, and reaching at a crossover leaves you staggered. Stealing from a player **in the air** (or just after his release) gets a freeze, shake and letterbox. Cooldown: 5 s, down to 1 s at max defence. |
| **RUSH + STEAL** | RUSH then STEAL: the same steal with a **much longer reach**. Miss and you're stuck in endlag and lose more breath. |
| **RUSH** | A short, explosive burst you can **steer** (3 s cooldown). Running into a defender who's in front of you slows you down; rush through him instead and he gets rocked. **On defense:** press RUSH right after your man bursts and you follow his line a step further back, between him and the rim, then you're automatically in your stance for half a second. |
| **DASH** | **Swing the joystick quickly from one side to the other**: left → right dashes to the right. A shorter rush with no real cooldown, but each dash in a row costs more breath, and you're easy to strip while dashing. |
| **Cooldowns** | A button on cooldown goes dark with a white number counting down (RUSH, STEAL, the crossover's untouchable window). |
| **DEFEND / SCREEN / SHIELD** (hold) | On defense: a stance with arms out. You move slower, but you contest passes and draw charges if you're set. On offense: **set a screen**. Standing still is legal; moving into the defender is a **moving screen** foul. Anyone **running into your screen bounces off**. With the ball: **shield** it. A see-through bubble shows, you move very slowly, and you turn your back to the nearest defender. |
| **BENCH** (top bar) | Ask Coach Hayami to sit you down to rest, or to put you back in. He answers in a dialog and can say no. On the bench your 2nd breath comes back fast. |
| **📣 Calls** | "Ball!", "Screen me!", "Iso!", "Shoot it!", "D up!", "Switch!", "Help!", "Slow down!", "Push it!". Teammates may or may not listen. |
| **Ⓐ Team talk** | Freezes the game and opens a **group chat** with your teammates' portraits. Type anything ("CMON DEFENCE", "that blue-haired guy is too fast", "yall seen that block?"). Whoever has something to say answers in character; nobody is forced to. They know the game (score, who's who, the last plays), and they follow the matching tactic or refuse. |
| **TIMEOUT** | Each team gets 2. The other coach calls theirs during your runs and in close finishes. The huddle shows a game review in your teammates' own words, a substitutions panel and team tactics. |

Keyboard (for testing on a computer): WASD + Shift (double-tap a direction to dash), J shoot/pass/jump, K dribble/steal, L rush, Space defend, 1–4 pick a teammate, Q calls, T talk, P pause.

**Breath makes everything smaller.** With a low 1st breath, rushes, dashes and crossovers go shorter and slower, and their cooldowns get longer.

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

### New in 0.5
- **Radar: 5 stats, 10–100 each, no budget.** SHOOT, SPEED, DEFENCE, HANDLE and **PHYSICAL**. The value of each point grows toward the top on a smooth curve (98 and 100 are almost the same, but 90 is far better than 70). Every stat got a noticeable buff, shooting most of all.
  - **Handle** also makes you agile: you plant and cut instead of sliding (almost no slide at max).
  - **Defence** also drives the **defensive magnet**: your stick moves, rushes and dashes bend toward the spot in front of the ball handler. It's gradual with the stat and only helps; you still steer.
  - **Physical**: harder screens, more rebounds, knocking people over when you drive or screen, and you get slowed less by defenders (and slow them more). From about 72 your character looks bulkier: noticeable at 80, a lot at 100.
- **Heights from 1m60 to 2m17.** Tall players have longer bodies (and are drawn a little bigger); short ones the opposite. Taller arms reach further on steals. Set yours in *Your character*.
- **Breath, harsher.**
  - A low **2nd breath** slows everyone and shortens every rush, dash and crossover, whatever their stats.
  - The 1st breath refills slower the lower your 2nd breath is.
  - **1st breath at zero**: you stop and gasp, hands on knees, until it's back to 30%. No sprinting or explosive moves in the meantime.
  - **2nd breath at zero**: you **faint**. In 4v4/5v5 the coach subs you out.
  - Timeouts and the break before overtime give **+30% 2nd breath**.
- **Playstyles** (how someone plays: this drives the AI) and **traits** (what can put them in the Zone; traits no longer change how anyone plays). There are 20 playstyles:
  - **10 special ones:** the Invisible Passer, Paint Anchor, Copycat (gradually copies up to 70% of the strongest opponent's stats), Deep-Range Shooter (no range penalty to 10 m, slow windup), Unpredictable Scorer (contested fadeaways), Floor General (sharp crossovers, steps into passing lanes), Rim Runner, Screen Setter, Perimeter Lock (hand-checks drain the handler) and Second-Chance Hustler.
  - **10 role players:** Catch-and-Shoot Wing, Pick-and-Roll Big, Tempo Guard, Corner Specialist, Energy Big, Slasher, Stay-In-Front Defender, High-Post Passer, Transition Runner and Off-Ball Mover.
  - See anyone's in *Players* (pause menu): tap a card for their **info screen**.
- **Opinions:** who an NPC likes decides who he passes to (trust for you). Humble players and pass-first playstyles care less; the Unpredictable Scorer cares a lot.
- **Duels:** if two or three defenders are on you, they're all in the duel (harder). A help defender arriving while you're being guarded is another 10% roll. Light pads is now a single round.
- **Slider QTEs:** a big **TAP** button, half a second before the bar starts moving, and it only counts as a miss after the bar passes the zone more than three times. Rebounds show everyone fighting for it.
- **Zone colours** follow each character's eye colour.
- **Bigger court**, much bigger backboards.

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

  - **You** are a Defender and a Playmaker for now. The main cast will pick theirs. Styles also shape how NPCs play: Aces shoot more, Playmakers pass more, Defenders gamble for steals, Emperors attack with dashes and crossovers.
  - In the Zone, everything is better:
    - all ratings go up;
    - steal and defensive fields get wider;
    - shots are more accurate;
    - rushes and crossovers go further, with longer untouchable windows and more broken ankles.
  - **How it looks:** the court and everyone outside the Zone go slightly darker and **slightly slower**. You (and any other player in the Zone) stay bright, with a red aura and a long red trail.
  - The Zone hands your 2nd breath +50% (it can overflow, shown in gold). Your 1st breath barely moves, but the 2nd burns even standing still. Under 30% the Zone weakens; under 10% you fall out.
  - NPCs know: teammates feed the player in the Zone, and the other team doubles him.
  - **Z** (next to Ⓐ) is a test button that drops you into the Zone.
  - **Music:** the match song fades out while your Zone song fades in at the same time, and the other way round when the Zone ends.
- **Duels (QTE).** When you're dribbling into a set defender, or you're in your stance on a dribbler, there's a **10%** chance the moment becomes a duel.
  - The game freezes and a dialog opens, Mirehollow-style: **his big portrait** (or an imported picture), his lines as bubbles, a **GO** button and a text bar. He may trash-talk or stay quiet. Type anything you want, or just hit **GO**.
  - Then you race him in a quick minigame:
    - **Memory:** find the four matching cards.
    - **Mental math:** first to the answer.
    - **Light pads:** follow the pattern; the first to lose track loses.
    - **Stroop:** tap the ink colour, not the word.
    - **Tap circles:** osu-style.
  - How strong he is sets his speed. NPCs are fast in all of them, light pads especially.
  - **The defender wins:** he takes the ball, and the handler is stunned. **The handler wins:** a half-second burst, untouchable, and the defender is stunned.
- **Slider QTEs.** A bar sweeps across a zone; stop it inside. A harder opponent means a faster bar and a smaller zone.
  - **Steal:** when your steal field is on a dribbling handler and you press STEAL (10% chance, up to 60% at max defence). You time the bar; he rolls on his handle. Only you hit: a clean steal. Only he hits: you're frozen and might lose your ankles. Both miss: the ball is knocked loose. It works the other way too: when someone reaches at you, you time your handle.
  - **Rebound:** 10% of contested rebounds. More and better opponents around make it harder; teammates close by make it easier.
  - **Block:** when you shoot over a defender jumping to block, or jump at a shooter. The winner gets the block or the clean shot.
- **Radar (4 stats).** Every player has a radar chart; see *Players* in the pause menu.
  - **Shoot:** shot and pass accuracy.
  - **Speed:** feet, rush and vertical jump.
  - **Defence:** steal, defend and block windows.
  - **Handle:** crossover windows and distance, rush with the ball, pass speed.

  Each stat also makes its own moves cheaper on your breath. Set yours under **Your character** on the title screen. There's **no limit** any more (10–300 each), so you can make something ridiculous.
- **Ratings, Kuroko-style.** Every player has ratings for shooting (three, mid, finish, dunk, FT), playmaking, handling, speed, stamina, strength, jump, perimeter and interior D, steal, block, rebound, IQ and height. They don't scale realistically: a low rating is a real weakness, and a maxed one is absurd (a max handle crossover goes much further and stays untouchable much longer). **You** start solid but not great, in the high 60s.
- **Test stars: RED** (your SG) and **BLUE** (their PG). Both are monsters, with ratings in the 90s and signature combos (rush into chained crossovers and dashes, quick give-and-go passing).
- **Matchups.** Before tip-off (and from the pause menu or a timeout) you choose who marks whom. Tap an opponent to change your player's man. The other team mirrors it.
- **Brains.** Each NPC runs on a personality: greed, discipline, aggression, hustle, composure, IQ, ego and temper. These decide:
  - when they shoot or pass, and whether they listen to calls and team talk;
  - whether they hustle back on defense;
  - how they handle pressure in the last seconds;
  - what they say at timeouts and after the game.
- **NPCs use the same moves as you.** They gather and pulse white, pump fake, pass, lob, dribble-move, rush (and rush-follow on defense), dash, shield, steal (tap and hold), rush-steal, jump, set screens, call for the ball, foul, get tired and cramp. Handlers **notice a defender sneaking up from behind** and pass or burst away.
- **Contact, staggers and knocks.**
  - Bumps jolt both players.
  - A handler running into a defender in front of him gets slowed.
  - Hard collisions stagger both. A stagger shows stars over the head and slows you for a moment, and sometimes you trip.
  - A trip can rarely turn into a **tweaked ankle**: slower for a while, and the coach subs you out.
- **Cinematics:** dunks, blocks, broken ankles, buzzer beaters, clutch baskets, steals, perfect releases and the Zone get a short hitstop, slow motion, a punch-in zoom, letterbox bars, an impact flash and camera flashes in the stands.
- **Team AI.**
  - Offense: motion, pick & roll, isolation, pound it inside, push the pace, slow down, feed the hot hand.
  - Defense: man-to-man, tight pressure, pack the paint, switch everything. Each defender sticks to **his own man** (only one helper and one doubler at a time), so passing is the way to beat a set defense.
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

## The AI layer (OpenRouter, your key, opt-in)

**Dialogs are Mirehollow's**: big portraits standing at the bottom of the screen, each person's line in a bubble over their head (older lines float up and fade), a chat bar where you can write anything (*actions* in asterisks), quick buttons, and group conversations where you tap a portrait to talk to one person. Every conversation goes into the **📜 chat log** (pause menu, title, school menu, or the Log button in any dialog).

**They know what's going on.** Mid-match, every prompt carries the score, the clock, every player's look (hair colour and style, eyes, height), playstyle and stat line, and the last plays from the match log. So "that blue-haired dude is fast" means BLUE, and "yall seen that?" right after you blocked him gets an answer about the block.

**Context rules** (AI settings): your own rules, added to every conversation; they override the defaults, like Mirehollow's. **Main story** (on by default, editable): you're a gaijin who just moved to Japan, and your reputation starts low.

The game runs **fully offline with zero credits**. Every NPC, tactic, reaction and student is premade data plus conditional patterns. AI calls happen **only when you actually talk to someone**, so a match where you don't open your mouth costs nothing.

Set it up under **AI** on the title screen: paste your OpenRouter key (stored only on the phone), pick a model (Gemini 2.5 Flash by default; the list is loaded from OpenRouter), temperature and reasoning. Then switch each feature on or off:

| Feature | When it calls | What it does |
|---|---|---|
| **Duel talk** | You type in a duel dialog | The opponent answers in character, or stays silent. One short reply per message. |
| **Coach** | You press BENCH and type | Coach Hayami answers and decides: rest you, put you back in, or refuse. |
| **Students** | You type to a student | The student answers in character, with what they know (their rumours, what they've seen you do, the time and place). |
| **Team talk** | Ⓐ with free text | Your teammates read the message, then each one obeys or refuses based on his personality. The result maps onto the existing tactics. |
| **Remember** | You press Remember on a student | One call writes their info tab (personality, how they speak, what they think of you, what they know) from the conversation's tone and what happened. |
| **📱 Texting** | You text someone, or now and then someone texts you (at school) | A short reply in their voice, remembering the thread. |

Each call sends a small, compact prompt (who they are, where you are, a few recent lines) and asks for a short answer, so a typical conversation costs a fraction of a cent. With no key, or a feature off, everyone falls back to their canned lines.

**Why not give every student a brain?** Forty students thinking all the time would burn credits for nothing. Instead, the crowd is **simulated for free**: schedules, gossip groups, rumours that spread person to person, and reactions to what they witness. The AI only wakes up for the one person you're talking to. **Remember** turns a nobody into a real character with a written sheet, and only those get saved.

## New in 0.10

- **People feel alive:**
  - Every stranger has their own personality, voice, humour, life and mood of the day.
  - Timestamped memories; they remember what you said and texted.
  - Strangers don't name-drop.
  - Only your school knows about the gaijin transfer student.
- **SP bags:** SP1 + SP2 buttons, with 11 bags and 11 new SP2 moves (Misdirection, Thor's Hammer, Court Vision, Spider Web…), plus Himuro's Mirage bag.
- **Canon fixes:** realistic Physical and Speed, Himuro buffed, more characters with SP bags, a voice note for the main cast.
- **Group chats are a swipeable carousel**, and chats fade out instead of cutting off.
- **Phone:** *send photos*, stickers and more; texts are remembered.
- **Spectators:** invite people to watch your games; they remember the result and gossip about it.
- **Default portraits** for citizens and players.

## New in 0.9.1

- **A cleaner interface:**
  - A simpler title screen with no sideways swiping.
  - Quick match setup on its own screen.
  - Compact pause and story menus.
  - Tabbed controls.
  - A final screen built around your own stat line.
  - Every menu fits a phone screen.

## New in 0.9

- **A live sideline:**
  - Bench players on the bench, the coaches in their boxes, a referee on the floor who breaks up fights.
  - Walk to your bench (Ⓐ there) to come out, or answer the coach when he calls you. On the bench, talk to the coach and your bench mates.
  - Substitutions happen at dead balls, with players walking on and off.
- **The final buzzer:** the winners celebrate (their bench runs on), the losers walk back to their bench.
- **NPCs huddle and talk among themselves** at stoppages (turnovers, runs, the Zone, rivals); you can listen or jump in.
- **Canon relationships** between characters (passing, dialogue, story, the character list).
- **Two portraits per character:** outside games, and in games (jersey).

## New in 0.8.1

- **Full-Court Press** locks onto the ball handler's front, tighter with more Defence. At 85–100 nothing shakes you off.
- **A full soundscape**, all synthesised:
  - On the court: footsteps, squeaks, swish, rim, dunk, whistle, a living crowd.
  - In the story: the school chime, city traffic, birds, crickets, rain, footsteps by surface.
- **🔊 Music & sound** sliders.

## New in 0.8

- **📚 Characters** (title): every official character, by school, all editable (look, traits, AI description, portrait, Zone song).
  - New canon teams in quick play: Kirisaki Daiichi, Seihō, Shinkyō, Teikō, Vorpal Swords, Jabberwock.
- **Physique** depends on physical stats and height: short and strong looks huge, tall and weak looks skinny.
- **Kits:** light and dark versions of every team, swapped automatically on a colour clash.
- **Live dead balls:** no teleporting after baskets and out-of-bounds. The inbounder walks the ball to the line, everyone else runs to their spots.
- **Ⓐ (red):** tap to talk to the closest player (and whoever's near); hold to talk to everyone.
- **Effort** per character, changing during the game. Lazy stars may show up late. Losing makes the hungry ones chase the Zone.
- **NPCs walk up and talk to you** after big plays (posterized, ankles broken, a steal, high-fives, "pass the ball!").
- **SP moves:**
  - The cut-in freezes the game, and SPs leave eye-coloured afterimages.
  - Full-Court Press locks you onto the ball handler.
  - A smarter Direct Pass.
- **Story:**
  - Tennis courts and more clubs, a capped outdoor court, staggered arrivals.
  - The pool gag, new minigames (sprints, count the passes, rhythm), varied classes and drills.
  - Part-time jobs, student portraits for every boy and girl.
- **🏅 Trophies** (title).
- **Music:** shuffled playlists, a random Zone song, a compact song list.

## New in 0.7

**Matches:**
- **SP moves:** each player can have one special technique. Tap the **SP** button when it's ready.
  - Direct Pass, No-Fly Zone, Mirror Match, Logo Launch, Formless Shot, Ankle Breaker, Meteor Jam, Brick Wall & Roll, Full-Court Press, Tip-Out Frenzy.
  - Each has a cooldown (30 s to 1 min) and a cinematic cut-in, and is much stronger inside the Zone.
  - Choose yours in Customize.
- **Character-dependent opinions:** whether a grudge or your reputation stops someone passing to you depends on who they are (win-first, kind and team-first players barely care; selfish ones do).
- **Kuroko plays like Kuroko:** no dribbling, all passing.
- **The Zone** only counts triggers once adrenaline is full, drains a little less second breath, and leaves you at 30% adrenaline.
- **More action codes** for talks on the court: deny (face-guard), post, screen, SP now, timeout, sub in, hack (intentional foul), calm, help.

**Quick play:**
- **🏆 Tournament** on the title screen: an 8-school bracket you play through.
- **Shōhoku** is in the team picker.
- Away teams' gyms use their colours.
- No reputation changes.

**Story:**
- **Tokyo instead of a town:** narrow neon-signed buildings on every lot, utility poles and wires, a scramble crossing, traffic and trains.
- **Crowds** that follow you around, and faster walking for everyone.
- **The school** gets an outdoor court and a cafeteria hall.
- **Three other schools' gyms** in town.
- **Practice** starts once the team is together.
- **Random events, weather, festivals, tournaments and delinquents** (see Story mode below).

## Story mode (0.6–0.7)

**Title → 📖 Story** → pick one of **5 slots**. Each slot is its own life, with its own people, phone, reputation, HP, money, chat log and stats.

**A day:**
- **7:00, your room.** Walk to the front door: go to school (20 min), go out into town, or stay in. Your bed lets you nap or sleep until morning.
- **8:30, class** in **1-B** (with Kuroko and Kagami). Walk into the classroom: class is a **one-minute cognitive game** (mental math, flash memory, the Eagle Eye shell game, the whistle, play sequences, colour words). Then it's lunch. The 13:10 class works the same way and is optional.
- **15:30–19:30 (Mon–Fri), practice** in the **gym**, its own building east of the main one:
  - Riko's briefing.
  - **Two drills**, each a one-minute cognitive game.
  - A **scrimmage** on the school's own court: first-years against second-years like episode 1, or whatever mix Riko feels like (3v3, 4v4, 5v5).
  - Practice makes your story stats grow.
  - Skip it, or show up late, and Riko remembers.
- **Sundays at 10:00, practice games** against Kaijō, Shūtoku, Tōō, Yōsen, Rakuzan or a random school.
- **Nights:** the town is open. Stay out past 1:00 and you pass out.
- **Time** runs at one minute every half second, and crawls while you're in a conversation.
- **0.7, practice start:**
  - Practice begins when everyone at school today has reached the gym. You can chat until then.
  - Talk to Riko (**🏀 Start practice**) to begin early.
  - Half an hour after everyone's in, she yells and starts it anyway.
  - Arrive more than 30 minutes late and they're already running laps.
- **0.7, events:** something happens about once an in-game hour, around you.
  - **At school:** the bread rush, shakedowns behind the gym, bullying, confessions, a love letter in your shoe locker, the fire drill, the uniform check, club recruitment, Kise and his fans at practice, Momoi, the puppy in the box, and the **Monday 8:40 rooftop declaration**.
  - **In the city:** pickpockets to chase, the Black Fang gang, gang fights, bōsōzoku convoys, street performers, lost tourists, a cat in a tree.
  - **Every other Saturday:** the **shrine festival** or a **3-on-3 streetball tournament**.
  - **Rain** some days.
- **0.7, delinquents:**
  - Gōda's behind-the-gym crew at school; the Black Fang in the streets at night.
  - **Kamiya-sensei**, an ex-gang teacher.
- **Canon notes:**
  - The rooftop declaration, Kise's recruiting visit, Momoi's visit and Nigō follow Kuroko no Basuke's first arc.
  - Shōhoku's roster follows Slam Dunk.
  - The yankii and sukeban crews and the ex-biker teacher are original characters in the spirit of delinquent manga like GTO.

**The places:**
- **Home:** your room, the living room, kitchen, bathroom and entrance.
- **Seirin High:**
  - Main building: two floors and a roof. The 0.5 bugs are gone: furniture stays inside the walls, desks fit every room, and doors stay clear (a room can't be blocked).
  - Clubhouse: kendo, art, literature.
  - A fenced **pool** with its changing house, lanes, starting blocks, showers, a lifeguard chair and bleachers.
  - The courtyard and fountain, the park and pond, the sports field, the bike lot.
  - The **front gate**: walk through it to go home or into town.
- **The city (320 × 280 m):**
  - The station and plaza, apartments and houses, offices, the parking lot.
  - The covered **shopping street**: Maji Burger, a konbini, Karaoke UTA, Ramen Hanabi, the Game Center (arcade hoops), Sports Kanda, Café Lemon.
  - The mall, the **central park** with a full outdoor court, a pond and a **shrine**.
  - The **riverside streetball court**, the river and its bridges.
  - The hospital (Kiyoshi is in room 304 at first), the Tokyo Metropolitan Gym, and Seirin's front gate.
  - Shops sell food that heals you; vending machines are everywhere.

**The people:**
- **The Seirin club:** Kuroko, Kagami, Hyūga, Izuki, Mitobe, Koganei, Tsuchida, Furihata, Fukuda, Kawahara, Kiyoshi (back from hospital around day 22), coach **Riko Aida** and **Nigō**.
- **Other schools' stars** around town on their own schedules:
  - Kise with his fans at the station on weekends.
  - Aomine and Momoi at the riverside court in the evening.
  - Midorima and Takao at the shrine on Saturdays.
  - Murasakibara at the konbini, Himuro, and Akashi (rarely).
- **90 students** spread all over campus and **90 townsfolk**: salarymen, kids, grandparents, other schools' students, street ballers. Shop staff too.
- **Schedules:** everyone has one. They walk there, sit in class, eat lunch where their personality takes them, gossip in groups, stay late at the gym, or go to Maji Burger after practice.
- **Relationships, Mirehollow-style:**
  - A **bond** from −100 to 100, shown as Enemy … Best friend, plus an AI-set **label** (rivals, crush, partners…).
  - A mood, **memories** of what they saw and heard, and feelings about each other.
  - It's slow to build and quick to lose.
- **Traits** (personality) change what the game does. Some examples:
  - **Ghost:** Kuroko appears right next to you.
  - **Gossip:** overhears conversations.
  - **Wary:** bonds grow at half speed.
  - **Introvert / Social butterfly:** avoids crowds, or walks up to you.
  - **Hot-tempered:** a bump can turn into a fight.
  - **Afraid of dogs:** Kagami vs Nigō.
  - **Silent:** Mitobe only acts.
  - **Pun machine:** Izuki.
  - **Kitchen hazard:** Riko's bento.
  - …around 40 in all.
- **You start with no contacts.** Ask for numbers once people like you.

**Talking:**
- **Ⓐ** talks to the nearest person (and whoever's hanging out with them).
- **Hold Ⓐ** to say or do something to everyone around you.
- **With the AI on,** what people agree to happens:
  - they follow you, or drag you somewhere;
  - they start a fight;
  - they play a 1-on-1, 2v2 or 3v3 right there, in the gym or on a street court;
  - they give you their number, a present or money;
  - they walk off, or someone nearby joins in.
- **Offline,** keywords do the basics.
- **Fights** use Mirehollow's system. Lose and you wake up in the nurse's office or the hospital.

**The HUD:**
- The clock, the place and your HP on the left.
- Money, the **📱 phone**, the 📖 journal, the 💬 log and ⚙️ on the right, at the top like Mirehollow.
- A yellow goal tag tells you where class, practice or the game is.

## The school (0.4–0.5, replaced by Story mode)

**New in 0.5:**
- **Talking** uses the Mirehollow chat. If they're hanging out with friends, the friends join in.
- **Fights** work like Mirehollow's: type an *attack* in asterisks. It hits or misses depending on who you're fighting, then you dodge their attacks with a ❤️ in a box. Delinquent friends jump in. Lose and you wake up in the nurse's office. People film it, it becomes a rumour, and your reputation pays.
- **Reputation** (⭐ on the title screen) starts at −35 when the gaijin story is on. It's slow to earn and quick to lose: games, ankle-breakers, the Zone, fights and how you treat people all move it, and the AI can nudge it after conversations. Low reputation changes how the colder students greet you.
- **📱 Phone:** your teammates and the coach are in your contacts. Students get added when you **Swap numbers**. Text anyone; they text you back.
- **The joystick appears wherever you touch**, like Mirehollow.
- **The art got a pass:** plank floors, paving, polished halls, windows with curtains, wall shadows, fuller trees, flowers.
- **World music** plays at school.

**Title → SCHOOL.** A top-down campus, Yandere-Simulator style, with places that are **named spots** (the game always knows where everyone is, like Mirehollow):

- **1F:** classes 1-A to 1-C, the staff room, the principal's office, the nurse's office, the cafeteria, the entrance with shoe lockers (genkan), toilets, two staircases.
- **2F:** classes 2-A to 3-B, the library, the science lab, the music room, toilets.
- **Rooftop** (east stairs): water tank, benches, a fence.
- **Outside:** the front gate and path, the courtyard with its fountain, the park, the pool with changing rooms, the sports field with a track, the bike lot, the **gym** (walk in and press PLAY for a match), the space behind the gym, and the clubhouse (kendo dojo, art club, literature club).

**Students** wear black gakuran or sailor uniforms (skirts for the girls), with mixed skin tones, hair and faces. They follow the school clock: arriving, sitting in class, lunch in the cafeteria or courtyard, clubs, heading home. Between classes they **gossip in groups**, and **rumours spread**, including ones about your games (a big loss, broken ankles, the Zone). If you sprint into people or something happens in front of them, they **back away, stare, or pull out their phones to record**.

**Talking:** walk up to anyone and press TALK. Any student gets a placeholder name, class, club and personality on the spot. Type whatever you like. **Remember** makes them an official character: they get a profile in the **Journal** with an info tab (AI-written if enabled), you can import a portrait for them, and they're saved.

## Saving

**💾 Save & backup** (title or school menu), like Mirehollow:
- **Export or import** a full backup file. Importing first saves a restore point and warns you if the file holds less progress than the phone.
- **Restore points** are kept inside the app (the last 8).
- **Auto-backup file:** pick it once and the game rewrites it every few minutes and when you leave the app. Choose **Google Drive** in the picker and that's a cloud save.

A backup holds everything except your API key and imported songs.

## Music

Three songs ship with 0.4.0: **Koushu** and **Raising the Curtain** (match playlist, shuffled) and **Gyakushuu** (the Zone song). Add more in `app/src/main/assets/web/music/` and list them in `music/playlist.js`:

```js
window.GK_PLAYLIST = { tracks: ['koushu.mp3', 'raising-the-curtain.mp3'], zone: 'gyakushuu.mp3' };
```

- **Sections (0.5):** every song can be in **G**ame (matches), **Z**one, and/or **W**orld (school, menus); toggle them in *Music*.
- **Import your own songs** from the phone (*Music → Import a song*). They're stored in the app.
- **The Zone song is per character:** yours is in *Music*, and anyone else's is in their info screen. Under the Zone song, the match song keeps playing silently, and when the Zone ends (or its song does) it fades straight back in where it would be.
- **Dialogs** don't turn the music down anymore: it gets a reverb. If the phone's WebView can't process the songs, the game notices and simply leaves them as they are.
- `tracks` play shuffled, on a loop, during your matches.
- **Your Zone song is yours to pick:** title → **Music** lets you preview every song and choose which one plays when you enter the Zone.
- Entering the Zone **crossfades**: the match song fades out while the Zone song fades in together, and back when it ends.
- Music gets quieter during duels, QTEs, dialogs and menus.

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
| `js/sprites.js` | The character rig: human heads with 16 hair styles and glasses, jersey/gakuran/sailor outfits, live limbs, poses, plus the ball |
| `js/game.js` | Also the renderer: camera, depth sorting, rings, cones, meters, cinematics; the Zone triggers and scenario codes |
| `js/qte.js` | Duels (1 vs 1 or a double team: dialog, GO, five minigames, results) and the slider QTEs (steal, rebound, block) |
| `js/chat.js` | The Mirehollow chat: portraits, bubbles over heads, ghost lines, group targets, quick buttons, the phone view, the chat log |
| `js/social.js` | Reputation (the gaijin story) and the phone (contacts, threads, incoming texts) |
| `js/fight.js` | Mirehollow's turn-based fights and the ❤️ dodge box |
| `js/info.js` | The character info screen: portrait import, the pixel avatar editor, triggers, traits, playstyle, radar, Zone song, an AI-read description (with AI auto-fill) |
| `js/llm.js` | OpenRouter calls (`say`, `json`, model list), only used when you talk |
| `js/menu.js` | Title screen, character customization, radar editor, music, AI settings, matchups, the coach |
| `js/world.js` | Every place: the room builder (furniture kept inside walls and away from doors), the school floors, the gym, the cafeteria, home, the Tokyo streets (chunk-rendered, infill buildings, poles and wires), rival school gyms, shop interiors, traffic and trains, collision, pathfinding |
| `js/story.js` | Story mode: 5 slots, the clock, the day (class, practice, Sunday games, sleep), moving and doors, the HUD, rendering |
| `js/story_people.js` | Everyone in the story: schedules, life on the map, relationships, traits in action, conversations with action codes, pickup games, the journal, phone contacts, the delinquent crews, crowds that follow you |
| `js/story_events.js` | The event director (about 20 random and scheduled events), weather, the festival and fireworks, the streetball tournament |
| `js/sp.js` | SP moves: the catalogue, cooldowns, effects, cut-ins, AI use |
| `js/canon.js` | Every official character beyond Seirin and the Miracles, the canon teams, the character list, student portraits |
| `js/match_life.js` | Effort, late arrivals, NPCs walking up to talk to you during games, NPC huddles |
| `js/sideline.js` | The live bench (seats, coaches, walking subs, coach calls), the referee, the end-of-game celebration |
| `js/trophies.js` | Achievements |
| `js/tourney.js` | Quick-play tournaments: bracket, simulated games, saving |
| `js/minigames.js` | The one-minute cognitive games (classes and practice drills) |
| `js/cast.js` | Personality traits, the Seirin club, the other schools' stars, team kits, avatar/trait edits, rosters for the team picker |
| `js/codes.js` | Action codes (what people agree to happens in matches), court talk with everyone, fights on the court |
| `js/music.js`, `music/playlist.js` | Match music: shuffled playlist, a Zone track, ducking. Put songs in `web/music/` and list them in `playlist.js` |
| `js/input.js`, `js/hud.js` | Touch controls, HUD, menus, huddle, box score, logs |
| `js/audio.js` | All the sound, synthesised (no audio files): the court, the crowd bed, the story's world (chime, city, birds, crickets, rain), footsteps by surface |
