# Changelog

## 0.10.0: People who feel alive, SP bags, spectators

- **Strangers are real people now.** Every generic student, citizen and shop worker has their own personality card:
  - Who they are: personality, way of talking, sense of humour, what they're into, something going on in their life.
  - How they feel today, which changes day to day.
  - What they're doing right now.
  - The AI uses all of this, so two strangers never sound alike, and offline they mention their own day and interests too.
- **Better memory:**
  - Memories are timestamped ("yesterday 17:40", "3 days ago").
  - Every conversation leaves a note of what you said, so people can bring it up, joke about it or hold a grudge.
  - Texts are remembered too.
- **No more "Yes? I'm Ueda Yuma.":**
  - Strangers don't introduce themselves unless asked; their tag stays "???" until they tell you their name.
  - They only know YOUR name once you've said it.
- **The gaijin thing, realistically:**
  - Only Seirin knows about the foreign transfer student and their reputation.
  - Out in the city you're just a foreigner, and most people don't care.
  - Some are curious, some try their school English, a few are stiff or rude, a few love foreigners.
- **Bumping into someone sticks:** they know it was you ("You're the one who just slammed into me!").
- **Default portraits:**
  - New slots for citizens (men and women) and for players in games (boys and girls), for anyone without their own portrait.
  - Find them under Defaults in the character list, or Portraits in the story menu.
- **Canon fixes:**
  - Kagami and Aomine are athletes, not tanks: Physical 90 → 79 and 88 → 74.
  - Murasakibara is huge, not quick: Speed 83 → 71.
  - Himuro is now at Kagami's level, with his own SP bag (Mirage).
  - New SP bags for Mayuzumi, Hanamiya, Haizaki, Nash, Silver, Nebuya, Hayama, Mibuchi, Hyūga, Imayoshi, Sakurai, Wakamatsu, Nijimura and more.
  - The main cast have a VOICE note (speech habits, emotional baseline) so the AI keeps them in character.
- **SP bags: SP1 + SP2.** Every SP is now a bag of two moves on two buttons, each with its own cooldown:

  | Bag | SP1 | SP2 | SP2 cooldown |
  |---|---|---|---|
  | Phantom | Direct Pass | **Misdirection**: invisible to the other team for 4 s; reappearing freezes whoever's next to you | 30 s |
  | Aegis | No-Fly Zone | **Thor's Hammer**: under your basket, a 180° block slammed into the floor; the nearest opponents fall | 1 min |
  | Chameleon | Mirror Match | **Perfect Rhythm**: borrow the SP2 of the strongest opponent | 1 min |
  | Limitless | Logo Launch | **Catch & Shoot**: a marker calls for the ball; on the catch you shoot with no windup | 1 min |
  | Wildcard | Formless | **Streetball Fake**: off the board or floor back to yourself; the D bites | 30 s |
  | Emperor | Ankle Breaker | **Court Vision**: flash onto a pass or shot near you and take it, guaranteed | 1 min |
  | Ace | Meteor Jam | **Partial Zone**: 10 s of max sprint, leap and dunk power, with a faint trail | 2 min |
  | Titan | Brick Wall & Roll | **Vice Claw**: rebounds and loose balls from twice the reach | 1 min |
  | Lockdown | Full-Court Press | **Spider Web**: an aura that slows their dribble and widens, speeds up and unblocks your steals | 1 min |
  | Hustle | Tip-Out Frenzy | **Diving Save**: launch at a loose ball and whip it to a teammate | 40 s |
  | Mirage (new) | **Mirage Shot**: released twice, can't be blocked | **Perfect Fake**: everyone near you bites | 30 s |

  - **Full-Court Press** now locks onto the closest opponent, not automatically the ball handler.
- **Conversations:**
  - Group chats are a **carousel**: the selected person is big in the centre and the others are smaller at the sides. Swipe to change who's in the centre; tap them to talk only to them.
  - When someone at the side speaks, they pop forward over the centre portrait.
  - Chats never cut off: whatever's being said finishes, then the scene fades. Goodbyes wait until you've read them.
- **Phone:**
  - *Actions* in texts are things sent through the phone (*sends a photo…*, stickers, voice messages, locations) and show as attachments.
  - People know they're texting, react to what you send, and remember it.
- **Spectators:**
  - "📣 Watch my game?" invites someone to Sunday's practice game; the AI can also agree to come.
  - Invited friends, plus a few curious students (or whoever's at the court for pickup games), watch from the far sideline and cheer.
  - Afterwards they remember the result and your line, invited friends like you a bit more, and the result spreads as gossip.

## 0.9.1: A cleaner interface

- **Title screen:** no more sideways swiping. It's now just the logo, 📖 Story, 🏀 Quick match, Tournament / Characters, and a small icon grid (You, Sound, AI, Trophies, Controls, Phone, Chats, Save, Rep).
- **Quick match** has its own setup screen (teams, players, length, level, court).
- **Pause menu** (match and story):
  - The score and clock at the top, then a big Resume and a 3 × 2 icon grid.
  - Quit is a small link at the bottom.
  - The broken Sound tick box is gone; Sound opens Music & sound, which has the on/off switch.
- **Controls** is now five short tabs (Move, Ball, Defend, Talk, Story) of "button → what it does" instead of a wall of text. The story menu opens it on the Story tab.
- **Final screen:**
  - A big score line, then **Your game** stat tiles (PTS, REB, AST, STL, FG) and what your teammates thought.
  - The full box score folds away and scrolls inside its own box.
- **Conversations:** name tags under the portraits no longer overlap when four or more people are talking.
- **Phone widths:** every menu now fits from 320 px up, with no screen wider than the phone. Cards, selects and chip rows wrap or shrink instead of pushing the page sideways.

## 0.9.0: A live sideline, the referee, celebrations, canon relationships

- **The bench is a real place:**
  - Bench players sit on their bench, and the coaches stand in their coaching boxes (Riko for Seirin, the canon coaches for the other schools).
  - To come out of the game, **walk to your bench** and talk (Ⓐ). The camera slides over so you can see it.
  - The coach can also **call you over** ("Come here!"); you sit at the next dead ball.
  - On the bench, Ⓐ talks to the coach **and your bench mates**.
  - The BENCH button is gone.
- **Real substitutions:** they happen at dead balls. The sub runs on from the bench, and the player coming out walks off and sits down. When the coach agrees to a change mid-play, it waits for the next stoppage.
- **A referee** runs the floor:
  - He follows the play from the far sideline and signals his calls.
  - He **charges in to break up fights**.
- **Punching someone during a duel** now actually starts a fight: the duel's off and the ref comes running.
- **The final buzzer:**
  - Most players stop, some a beat later.
  - The winners celebrate around their best player while their whole bench floods the court.
  - The losers trudge back to their bench.
  - Then the final screen.
- **NPCs talk among themselves** at the next dead ball, and the game pauses for it; you overhear and can jump in. Examples:
  - A teammate chewing someone out after a turnover.
  - A captain pulling his team together during the other team's run.
  - Teammates noticing someone's in the Zone.
  - Canon rivals (Kagami/Aomine, Kise/Haizaki…) trading words after one scores on the other.
  - With the AI on, it writes their lines.
- **Canon relationships:** characters know each other with real feelings — Kuroko & Ogiwara, Kise → Kurokocchi, Hanamiya vs Kiyoshi and Hyūga, Wakamatsu vs Aomine, Momoi ♡ Tetsu-kun, Kagetora's overprotectiveness, and so on.
  - Teammates know each other and the old Teikō group knows each other.
  - It affects who passes to whom, what they say (the AI is told), the story's starting relationships, and the character list ("Feelings").
- **Two portraits per character:** one for outside games and one for games (in their jersey). The in-game one shows on the court, in duels, on the bench, in SP cut-ins, and in the story gym.

## 0.8.1: Full-Court Press lock, a real soundscape, volume sliders

- **Full-Court Press:** you lock onto the ball handler's front, and how tightly depends on your **Defence**, gradually.
  - Around 40 it's just a steer; around 70 you hang on through most moves.
  - At 85–100 nothing shakes you off: rushes, dashes, crossovers, even a lost duel. Every shot is contested.
- **Sound:** everything is synthesised in the game (no audio files).
  - **On the court:** a deeper dribble on hardwood, sneaker squeaks on hard cuts, footsteps for you and the players near you, a net swish, metallic rim clanks, a dunk with the rim rattling, slaps for steals and blocks, whooshing passes, a pea whistle and a richer buzzer.
  - **SP moves and the Zone:** a cinematic hit for SP moves, a heartbeat for the Zone.
  - **The crowd:** a living murmur with voices in it that swells when the game heats up; cheers with claps and whoops; a chorus of "ooh". A full house at the arena, a few people in a school gym, the city around a street court.
  - **The story:**
    - The school chime at every bell.
    - Footsteps that change on wood, tile, grass and asphalt.
    - City traffic, birds at school, crickets at night, rain.
    - Trains passing, the shop-door chime, the register.
- **🔊 Music & sound:** separate sliders for music and sound effects (title screen, the pause menu during games, the story menu).

## 0.8.0: Every official character, live dead balls, effort, NPCs who talk to you

### Characters

- **📚 Character list** (title screen): every official Kuroko no Basuke character, by school, searchable. Tap anyone to change their look, traits, the description the AI reads, their portrait or their Zone song. Changes apply in every mode.
  - New this version:
    - The rest of Kaijō, Shūtoku, Tōō, Yōsen and Rakuzan (the Uncrowned Kings included).
    - Kirisaki Daiichi (Hanamiya), Seihō, Shinkyō (Papa), Ogiwara, Haizaki, Nijimura.
    - Jabberwock (Nash, Silver).
    - Alex, Kagetora and the coaches.
  - **New teams in quick play:** Kirisaki Daiichi, Seihō, Shinkyō, Teikō (the Miracles in middle school), Vorpal Swords, Jabberwock.
- **Physique follows physical stats and height:** a strong, short player looks huge; the same strength on a 2 m frame looks athletic; a weak, tall player looks skinny. Kagami, Aomine and Kiyoshi got their canon strength.
- **🖼 Student portraits:** import one picture for every boy and one for every girl at school (in the story menu or the character list). A portrait you give someone personally still wins.
- **Kits:** every team has a light and a dark kit; when the colours clash (white vs white, black vs black) the visitors change.

### Matches

- **Live dead balls:** after a basket or an out-of-bounds, nobody teleports.
  - The inbounder picks up the ball and walks it to the line; his teammates head up the court and the other team runs back.
  - The 5 seconds start once he's at the line.
  - In 3-on-3, after a basket the defence takes the ball under the rim and has to clear it past the arc.
- **The red Ⓐ:** tap it to talk to whoever is closest (anyone standing near is in the conversation too); hold it to talk to everyone on the floor.
- **Effort:**
  - Every player has an effort level from their character: workhorses give everything, lazy geniuses coast.
  - It changes during the game: behind on the scoreboard, competitive players dig in; at crunch time everyone tightens up; with a big lead, the proud ones relax.
  - High effort means faster feet, harder defence and more adrenaline. Players who can reach the Zone start hunting for it ("…fine. I'll get serious.").
  - **Lazy stars can show up late** (Aomine…) and walk in a few minutes into the game.
- **NPCs come and talk to you:**
  - Posterize the other team's top scorer and he walks up after the play ("Don't get the idea you're better than me"), then steps up his game.
  - Same if you break someone's ankles or steal from them.
  - Teammates come for a high-five, thank you for an assist, or tell you to pass the ball after three misses.
  - Shy players apologise instead. With the AI on, it writes the lines. Tap Ⓐ right after to answer.
- **SP moves:**
  - The game freezes during the cut-in.
  - Every SP leaves afterimages in the user's eye colour.
  - Full-Court Press now steers you onto the ball handler (push the stick to take over).
  - Direct Pass only fires when it creates a real chance: it never just bounces the ball back to whoever passed it.
- **Quick play and tournaments:** you start with a decent standing, so teammates do pass to you.
- **Music:**
  - Songs play shuffled (every song before any repeats).
  - Your Zone song can be 🎲 random.
  - The music list is compact (one line per song).

### Story

- **The school:**
  - Tennis courts with the tennis club.
  - Soccer and baseball clubs on the field.
  - Morning practice before class.
  - Only about five people at the outdoor court at a time.
  - Students arrive between 7:05 and 8:15, most through the front gate (spread out), cyclists through the bike lot.
- **Classes and practice:**
  - A different subject every period (P.E., music and ethics added), never the same game twice in a row.
  - Three new minigames: suicide sprints, count the passes, footwork rhythm.
  - Practice drills change every day.
- **More life:**
  - The swimming class and the boys "peeking" through the pool fence (don't stand next to them).
  - Teachers yell at you for running in the halls.
  - Kagami's tower of burgers, Kuroko's vanilla shake.
  - Bumping into someone makes them flash white and stagger back.
- **Part-time jobs:** a shift at Maji Burger (11:00–21:00) or a night shift at the konbini (from 20:00). Paid by how well it went.

### New: 🏅 Trophies

- 20 achievements across quick play, tournaments and the story (first dunk, poster, ankle breaker, the Zone, champions, beating Jabberwock, the rooftop declaration, the pickpocket, the festival goldfish…).

## 0.7.0: SP moves, tournaments, a living Tokyo, events and delinquents

### Matches

- **SP moves (10):** Direct Pass, No-Fly Zone, Mirror Match, Logo Launch, Formless Shot, Ankle Breaker, Meteor Jam, Brick Wall & Roll, Full-Court Press, Tip-Out Frenzy.
  - Each has its own cooldown (30 s to 1 min) and a cinematic cut-in.
  - In the Zone they're much stronger and recharge twice as fast.
  - Pick yours in Customize; the AI players use theirs.
- **Playstyles go deeper:** Kuroko (Phantom) never dribbles, he moves the ball; passers pass more, ball-hogs less.
- **Opinions depend on the character:** win-first and kind players (most of Seirin, Kiyoshi) barely let feelings or reputation change who they pass to; selfish ones (Tōō) do. Nothing is hardcoded per name: it comes from traits and presets.
- **Asking for the ball** (or several players feeding you in the Zone) is a request, not an order. Teammates can say no.
- **The Zone:**
  - Triggers only count after your adrenaline is full.
  - It drains a little less second breath.
  - Adrenaline drops to 30% when it ends.
- **Riko knows her bench** (who's on the floor, who's tired, fouled or hurt) and can sub people in when you ask.
- **More action codes** the AI can use in a conversation: face-guard someone, post up, set a screen, use your SP now, call a timeout, sub someone in, foul on purpose, calm down, help defence.
- **Grammar:** the log now says "You score", not "You scores".

### Quick play

- **🏆 Tournaments:** an 8-school knockout bracket (canon schools, Shōhoku as guests, random schools). You play your games; the others are simulated. Saved between sessions.
- **Shōhoku** (Sakuragi, Rukawa, Akagi, Mitsui, Miyagi…) joins the team picker.
- **Away games** are played in the host school's gym, in its colours.
- Reputation never changes in quick play.

### Story

- **Crowds:**
  - 160 students and 200 townsfolk.
  - Tokyo streets stay busy wherever you walk (pedestrians, office workers, tourists, delivery riders, police, idol otaku…).
  - Everyone walks about twice as fast, and so do you (walk 3.4 m/s, run 6.2 m/s).
- **Tokyo:**
  - Every empty lot became a narrow building with vertical neon signs (izakaya, karaoke, pachinko…).
  - Paved streets, utility poles with their tangle of wires, a scramble crossing in front of the station, a big screen.
  - Moving traffic that drives on the left and stops for you, trains on the line, a koban.
- **School:**
  - An **outdoor court** where casual players shoot around. Join them.
  - A separate **cafeteria hall** (curry, udon, set meals).
  - The old cafeteria is now the **school store** (bread).
  - Seirin and Riko are visible around school: at the shoe lockers and courtyard in the morning, in the halls at the 10:20 break, at lunch, unless they're skipping.
- **Other schools:** Kaijō, Shūtoku and Tōō buildings in town. Inside is their gym, with their floor and banner, and their team practising after school (Aomine mostly skips).
- **Practice:**
  - Starts only when everyone who's at school today is in the gym.
  - You can talk to people until then.
  - Ask Riko and she starts it early.
  - 30 minutes after everyone's in, Riko loses it and starts it herself.
  - Come more than 30 minutes late and the team is already running laps.
  - Practice doesn't raise stats any more.
- **Random events** (Mirehollow-style), around 20 kinds:
  - The bread rush at the lunch bell.
  - Delinquents shaking down a first-year, bullying in the halls.
  - The Black Fang bōsōzoku gang stopping you at night (pay, play them for ¥3000, or run), gang fights by the river, a bōsōzoku convoy (パラリラ♪).
  - A confession on the roof, or a letter in your shoe locker.
  - Kise turning up at practice with his fan club, Momoi's visit, finding Nigō in a box at the gate.
  - A fire drill, a pickpocket you can chase down, a cat stuck in a tree, street performers, a lost tourist, a grandma with heavy bags.
  - Club recruitment week, the morning uniform check, fans once you're famous.
  - Seirin's **"Monday, 8:40 on the rooftop"** declaration.
  - Every other Saturday: a **shrine festival** (stalls, goldfish scooping, a shooting gallery, fireworks) or a **3-on-3 streetball tournament** at the riverside (¥10,000 prize).
- **Weather:** rainy days (umbrellas, people head indoors, everyone hurries).
- **Delinquents:**
  - Seirin's behind-the-gym crew: Gōda the boss, Sabu, Tetsu, the sukeban Reiko and the errand boy Hirata. They skip class on the roof.
  - The Black Fang own the streets at night.
  - A new teacher, Kamiya-sensei, an ex-bōsōzoku who breaks fights up with a headlock.
- **New story AI codes:** start practice, run off, call a teacher or the police, skip class together, meet later at a place and time, settle the situation.
- **Fixes:**
  - Conversations no longer close by themselves right after opening.
  - Classmates asked to come along during class say "after class" (and catch up with you), or skip with you if that's who they are.
  - The avatar editor's colour swatches no longer overlap.

## 0.6.0: Story mode, Seirin, the city, action codes

### Story mode (replaces the school)

- **5 save slots.** Each is a separate life with its own people, phone (no contacts at first), reputation, HP, money, chat log and stats.
- **Your day:**
  - It starts in your room; the door takes you to school or into town, and your bed lets you sleep.
  - The school's front gate takes you home or into town.
  - **Classes** at 8:30 (and an optional one at 13:10) are one-minute cognitive games, then time jumps to lunch.
  - **Practice** Mon–Fri 15:30–19:30 in the gym (now its own building): Riko's briefing, two one-minute drills, then a scrimmage on Seirin's own court. First-years vs second-years like episode 1, or Riko's own mix. Your stats grow.
  - **Sunday practice games** against other schools.
  - Time runs at 1 minute per 0.5 s.
- **The school was rebuilt with the 0.5 bugs fixed:**
  - Furniture can't end up in walls, and desks fit each room.
  - Doors can't be blocked (lockers no longer seal classrooms; the music room can be entered again).
  - Paths snap to free ground, so nobody gets stuck on the stairs.
  - The pool is now a proper fenced pool.
  - More students (90), spread all over the campus.
- **A city twice Mirehollow's size:**
  - The station, the shopping street (Maji Burger, konbini, karaoke, ramen, arcade, sports shop, café — all enterable).
  - The park with a full court, a shrine, the riverside streetball court, the hospital, the arena.
  - Houses, apartments and your own building, plus townsfolk and shop staff.
  - Night lighting with street lamps.
- **The whole Seirin club:**
  - Kuroko, Kagami, Hyūga, Izuki, Mitobe, Koganei, Tsuchida, Furihata, Fukuda and Kawahara.
  - Kiyoshi, in hospital at first.
  - Coach Riko and Nigō.
  - Each has stats, a playstyle, Zone triggers, traits and a persona.
- **Other schools' stars** live in town on their own schedules: Kise, Kasamatsu, Midorima, Takao, Aomine, Momoi, Murasakibara, Himuro, Akashi.
- **Relationships (Mirehollow's model):**
  - Bond and tiers, AI labels, moods, memories, how characters feel about each other.
  - Witnesses and rumours that spread.
- **Talking:**
  - Groups, and hold Ⓐ to talk to everyone around.
  - With the AI, what people agree to happens: follow, drag you somewhere, fight, play a 1v1/2v2/3v3 on the spot, swap numbers, give you things, leave, join.
  - Offline keywords cover the basics.
- **The HUD** puts the phone and the menus at the top, like Mirehollow.

### Characters

- The old Zone "traits" are now **Triggers**.
- **Traits** are now personality, and the game acts on them:
  - **Ghost:** pops up next to people.
  - **Gossip:** overhears conversations.
  - **Wary / Kind:** bond speed.
  - **Hot-tempered:** bumps turn into fights.
  - Introvert, social butterfly, glutton, sleepy, late, punctual, prankster, silent, puns, afraid of dogs, workaholic, lazy, clumsy, flirt, superstitious, analyst, kitchen hazard…
- **Every character's info screen** has a **pixel avatar editor**:
  - Hair (22 styles), colours, skin, eyes, glasses, a ribbon, a feminine face, height.
  - Traits you can change, and a **description the AI reads**, with ✨ AI auto-fill.
- **Better girls:** lashes, softer brows, blush and lip colour, a tapered sailor top.
- **Six new hairstyles:** long wavy, side ponytail, braid, twin buns, pixie, half-up.

### Matches

- **Quick match team picker:** you play for Kōyō, Seirin, Seirin (black kit), Ryūmon, a random school, Kaijō, Shūtoku, Tōō, Yōsen or Rakuzan, against any of them. Three courts: arena, the Seirin gym, a street court.
- **Ⓐ talks to everyone on the court**, opponents included:
  - Pick one person, or switch To: everyone / team / them. Nobody has to answer.
  - **Action codes** make what they agree to happen. "Give me all the balls" gets you fed. Others: iso, green light, freeze-outs, tempo, defence, doubles, matchups, crashing the boards, hype, tilt, hard fouls, asking out, scuffles.
  - A ***punch*** starts a real fight; the referee gives technicals and can eject.
  - Hot-tempered players can start scuffles themselves.
- **Double Zone:** when you and a teammate are both in the Zone, you get a link, synced passes nobody can intercept, and a reaction from your teammate, AI-written if the AI is on.
- **The coach is Riko** when you play for Seirin.

### Gameplay fixes

- **High DEFENCE** resists ankle breaks and wrong-foots.
- **Defensive tracking:** your feet follow the ball handler by themselves, more with higher DEFENCE. At 100 it's nearly auto-tracking.
- **Quick steal:** the steal field moves with your lunge and hits the moment it covers the ball (it used to be checked only once). Taps home in on the ball.
- **Dashing** costs less breath; the 2nd breath drains slightly slower; dribble moves have a short cooldown for everyone (NPCs share all the same cooldowns).
- **The steal slider is decided by your tap only:** in the zone = you win, out of it = you lose. The result is shown.
- **Losing a duel or slider freezes you for 2 s** (blue tint): no rushes, no moves.
- **The circle over the ball handler** is now green (in reach), white (too far), orange (your steal is cooling down) or red ✕ (untouchable).
- **Half court:** the camera follows and zooms like full court, and a ball that goes into the other half is out.
- **Guards bringing the ball up** angle around a defender, burst past or hit the man ahead, instead of getting stuck.
- **The log** names ankle breaks, won/lost duels (all players involved), steal/block/rebound duels and freezes.
- **The fadeaway** leans the right way and glides further on a cubic ease-out.
- **Fixed:** chat text in *asterisks* was drawn on top of other text, in purple, because of a class-name clash.

## 0.5.1: passing from the SHOOT button

- **Passing works from SHOOT again (no PASS button):**
  - Hold SHOOT and push it out toward a teammate's real direction on screen to pass to him.
  - How long you held SHOOT sets the power.
  - Holding without pushing is your normal shot.
  - Dots in each teammate's colour around SHOOT show the directions.

## 0.5.0: Mirehollow dialogs, playstyles, a 5-stat radar, harsher breath

- **Dialogs, Mirehollow's way**
  - Big portraits at the bottom, bubbles over heads with older lines fading upward, a free-text chat bar and quick buttons.
  - Group chats: tap a portrait to talk to one person.
  - A chat log of everything.
  - Used by duels (now up to 3 defenders at once), the coach, team talk (a group chat where nobody is forced to answer), students and the phone.
- **Game-aware AI**
  - Prompts carry the score, the clock, every player's look and stats, and the last plays, so teammates know "the blue-haired guy" and that you just blocked him.
  - Context rules and the gaijin main story, both in AI settings.
  - Fixed: the coach's line no longer gets cut off; his decision waits until he's finished talking.
- **Radar**
  - 5 stats (PHYSICAL added), 10–100 with no budget, on a smooth curve that grows toward the top. Big buffs, shooting most.
  - Handle gives agility (no sliding). Defence gives a gradual defensive magnet.
  - Physical drives screens, contact, rebounds and a bulkier look.
- **Heights** from 1m60 to 2m17, with longer or shorter bodies and more steal reach for the tall.
- **Breath**
  - A low 2nd breath slows everyone and shortens bursts, and the 1st breath refills slower with it.
  - 1st breath at 0: gasping until 30%. 2nd breath at 0: you faint.
  - Timeouts and breaks give +30% 2nd breath.
- **Controls**
  - A PASS button aimed with the joystick.
  - DASH = swing the stick to the other side; the same swing while holding SHOOT = a fadeaway.
  - Steal tap goes for the handler by itself; the hold lunges further.
  - The crossover's untouchable window has a cooldown (5 s → 1 s with handle).
  - Cooldown countdowns on the buttons.
  - A green O / red X over the ball handler (can you strip him now?).
- **Playstyles (20)** drive the AI. **Traits** only trigger the Zone. NPC opinions decide who gets passes. The Copycat copies the best opponent over the game.
- **QTEs**
  - Group duels, plus a 10% roll when a help defender joins.
  - Sliders get a TAP button, a 0.5 s delay, and a miss only after more than 3 passes.
  - Light pads is a single round.
- **Info screen** for any character:
  - portrait import (transparent PNGs, size and offset)
  - traits, playstyle and radar
  - their own Zone song
- **Music**
  - Game, Zone and World sections.
  - Import your own songs.
  - The match song keeps running under the Zone song and fades back in.
  - Reverb in dialogs instead of turning the music down.
- **School**
  - Group talks, Mirehollow fights (❤️ dodge box, knockouts) and reputation.
  - Phone with number swapping and incoming texts.
  - The joystick appears anywhere you touch.
  - An art pass.
- **Saving:** Mirehollow's backups, with export/import, restore points and an auto-backup file (pick Google Drive for a cloud save).
- **Visuals**
  - Zone aura and trail in each player's eye colour.
  - A bigger court and much bigger backboards.
  - A steal swipe.

## 0.4.0: the school, AI talk, duels v2, new controls

- **The school** (title → SCHOOL)
  - A two-floor campus with a rooftop. 1F has classes, the staff room, the principal's office, the nurse, the cafeteria, the genkan, toilets and stairs. 2F has classes, the library, the science lab and the music room. Outside: the gate, the courtyard, the park, the pool, the sports field, the bike lot, the gym (PLAY a match from here) and the clubhouse.
  - Every place is a named spot, so the game knows where everyone is.
  - 40 students in black gakuran and sailor uniforms, with varied skin, hair and faces. They follow the school day (class, lunch, clubs, home), gossip in groups, spread rumours (including about your games), and back away or record what they see.
  - Talk to anyone. **Remember** turns a student into an official character with an info tab, a Journal entry and an importable portrait.
- **AI options** (title → AI): your OpenRouter key, model picker, temperature and reasoning, and per-feature switches (duel talk, coach, students, team talk, Remember). Calls happen only when you talk; with no key everything stays offline.
- **Duels v2**
  - A Mirehollow-style dialog with a big portrait, free text and a GO button.
  - 10% chance.
  - Results: the defender winning steals the ball (fixed), the handler winning gets a 0.5 s untouchable burst, and the loser is stunned.
  - Every minigame is faster on the NPC side, light pads especially.
- **Slider QTEs:** steal (10% → 60% with defence), rebound (10%, harder with more and better opponents, easier with help) and block.
- **Controls**
  - **Pass by sliding:** hold SHOOT and teammate-coloured diamonds appear; slide toward one, load power and release. A too-hard pass can be uncatchable for weak hands. Tapping a name chip is an instant ideal pass.
  - **DASH:** flick the joystick twice. A short burst with no real cooldown, an escalating breath cost and a vulnerable window.
  - **Steal:** tap to auto-aim, or hold to grow the lunge. **Rush + steal** reaches much further; missing it costs endlag and breath. Cooldown 5 s, down to 1 s at max defence.
  - **Rush:** slightly longer and further, costs more, 3 s cooldown. **Rush + jump** is shorter but higher, with a bigger catch window (better rebounds) and a small injury risk.
  - **Shield:** a see-through bubble, very slow, your back to the nearest defender.
  - **Screens** bounce players who run into them.
  - **Low 1st breath** shrinks and slows rushes, dashes and crossovers, and lengthens cooldowns.
  - Crossover distance restored. The pass meter fills faster.
- **Bench and coach:** BENCH opens a dialog with Coach Hayami (AI or offline), who decides whether you rest or go back in. The bench restores the 2nd breath fast; the 1st breath recovers slightly slower in general.
- **Matchups:** pick who marks whom before tip-off, from the pause menu and in timeouts.
- **Defense fixed:** defenders no longer all run at the ball. One helper and one doubler at most, everyone else stays home, so passing matters. Handlers notice defenders sneaking up from behind.
- **Stats, Kuroko-style:** lows are weaker, highs are absurd. The radar has no budget (10–300).
- **Test stars:** RED (your SG) and BLUE (their PG), with signature combos.
- **Styles shape NPC play** (Ace shoots, Playmaker passes, Defender gambles, Emperor attacks).
- **Look**
  - 8 new hair styles (Hinata, Gojo, Kaneki and Terumi-like among them), glasses, gakuran and sailor uniforms.
  - A full **character customization** screen with jersey, uniform and back previews.
  - Characters lean into their movement.
  - A squarer, more minimal UI.
  - A bigger court with bigger hoops.
  - The camera zooms out to keep everyone in view.
  - A white landing circle shows where loose balls and rebounds come down.
- **Zone look:** the world dims and slows slightly; Zone players stay bright with a red aura and a long red trail.
- **Air-steal cinematics:** freeze, shake, letterbox and flashes when you rob a player in the air.
- **Music**
  - Three songs: Koushu and Raising the Curtain (playlist), Gyakushuu (Zone).
  - A pickable Zone song with previews.
  - A simultaneous crossfade into and out of the Zone.
  - Quieter music in QTEs and dialogs.

## 0.3.0: humans, two breaths, the Zone, duels

- **Look and camera**
  - High-school players: skin tones, hair colours and styles, eye colours. The rig is unchanged, and the dribble crosses hand to hand.
  - Bigger court and a slightly closer camera. The camera always breathes and sways and rolls when you run, with wind streaks, and punches in on bursts and crossovers.
  - Rings on the floor: a ring on whoever has the ball (white, blue dribbling, red untouchable, green gathered). A red glow shows when someone is inside a defender's field.
- **Stamina:** two breaths. The 1st (quick, fast back) and the 2nd (the whole match, drains faster when the 1st is low, slow back). Successes and failures move the 2nd. Low 2nd means more injury risk.
- **Adrenaline and the Zone**
  - Adrenaline fades slower the higher it is and stays maxed once it maxes out.
  - The Zone needs a play-style trigger: Ace, Defender, Playmaker or Emperor. Aware NPCs chase their own triggers.
  - In the Zone: stat buffs everywhere, eye-coloured aura with two neon streaks, +50% 2nd breath, burns 2nd breath, weakens under 30% and ends under 10%. Teammates feed the player in the Zone and opponents double him.
  - **Z** test button to enter the Zone.
- **Duels:** 20% on dribble/defend engagements. Freeze, portraits and a short exchange, then memory, mental math, light pads, Stroop or tap circles against the opponent's strength. The winner bursts out; the loser is frozen.
- **Radar:** 4-stat radar (shoot, speed, defence, handle) for everyone. Editable for you on the title screen; it affects windows, distances and breath costs. Players view in the pause menu.
- **Controls**
  - Jumps are quick up with a hang at the top and land properly, with a lunge where the left stick points.
  - Rush + jump is faster and higher.
  - Steals lunge at the ball.
  - Chase-down blocks from behind work.
  - A quicker green on the shot bar (harder), full pass power in 0.6 s, pump fake at 0.5 s (repeatable).
  - Crossover distance nerfed a little.
- **Fixes:** "STEAL!" showed while the ball went back to the handler. Now a poke is a loose ball the handler can't grab straight back, and the steal only counts if the defense recovers.
- **AI:** wider, smarter spacing (with bunches from screens and cuts) and decent floor IQ for everyone.
- **Behind the scenes**
  - Music system: shuffled playlist, Zone track, ducking. The files go in `web/music/`.
  - Scenario codes saved with each game for the future AI layer.

## 0.2.0: portrait, animal students, 2K shooting

- **View and layout**
  - Portrait, with the court running up the screen: you attack the hoop at the top, and your own hoop at the bottom is see-through.
  - 1v1, 2v2 and 3v3 are half court (FIBA 3x3 style: 12 s shot clock, check ball, clear it behind the arc).
- **Characters**
  - Animal students in the Mirehollow family, pixel art, on a cheap paper-doll rig: one data line per character, procedural poses (the dribble is an arm sway).
  - Colour dots over teammates match their name chips.
- **Controls**
  - SHOOT uses a 2K-style release bar: let go in the green.
  - The shooter's contest cone is visible, and defenders inside it lower the odds based on their stats.
  - Hold SHOOT for 1 s to pump fake, then tap SHOOT to shoot, walk to step, or tap a teammate to pass.
  - Passing: tap a teammate's name to pick him, then SHOOT passes; hold longer for more power. Soft passes die or get read, bullets can bounce off weak hands.
  - RUSH and dribble moves can be steered.
  - Defenders can rush-follow their man and drop back into their stance for 0.5 s.
- **Feel**
  - Slower overall movement, and stamina drains faster when sprinting or rushing.
  - Fewer whistles, and no accidental stepping out with the ball.
  - Visible bumps; a handler is slowed by a defender in front unless he rushes through.
  - Staggers, ankle breakers, trips and a rare tweaked ankle.
  - Defenders bite on pump fakes.
  - Blocks swat the ball away with a big shake.
- **Cinematics:** hitstop, slow motion, punch-in zoom, letterbox, impact flashes, crowd camera flashes and speed lines.

## 0.1.0 — the basketball system

- **The game and its controls**
  - First playable build: 1v1 to 5v5 on a full FIBA court in a Japanese school gym, pixel art.
  - Floating joystick with full push to sprint.
  - SHOOT: hold to gather and pulse white, release to shoot, with a timing ring. 2 steps are allowed; a third is a travel.
  - Pass by holding SHOOT and tapping a teammate. Passes can be lobbed and intercepted.
  - DRIBBLE: hold to dribble, release for a quick burst with brief steal immunity. JUMP and STEAL use aim cones.
  - RUSH, plus DEFEND / SCREEN / SHIELD.
- **Rules:** FIBA:
  - 24/14 s shot clock, and 8 s, 3 s and 5 s rules;
  - backcourt, travelling, out of bounds and goaltending;
  - blocking, charging, reaching and moving-screen fouls, with a no-charge semicircle;
  - shooting fouls and and-ones, the team-foul bonus, foul-outs and overtime.
- **Bodies and teammates**
  - Stamina with resting recovery, cramps and benching for laziness.
  - Adrenaline and the Zone, for you and NPCs.
  - Player brains, team tactics, calls (📣), Ⓐ team talk, timeouts with game review, subs and tactics, and trust saved between games.
- **Logs:** match log, box score and teammates' impressions at the end.
- **Balance:** about 40–48% FG and 30–40% from three in 5v5, few blocks, realistic turnover and foul rates.
