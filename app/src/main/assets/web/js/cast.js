// Gakusei — the CAST: personality TRAITS (general traits the game's systems act on; the AI reads the description),
// the Seirin High basketball club (players, the coach, the dog), the other schools' stars, team kits, and the
// per-character edits (avatar look, traits, description) you can make from any info screen.
'use strict';
(function (GK) {
  const P = GK.mkPlayer;
  // ---------------------------------------------------------------- TRAITS (personality)
  // sys = what the game itself does with it (the story sim, matches); desc = what the AI is told
  GK.TRAITS = {
    hotheaded: { label: 'Hot-tempered', icon: '🔥', desc: 'Short fuse: a bump, a hard foul or an insult can turn into an argument or a fight.', sys: 'Bumping into them or mouthing off can start a fight; on court, hard contact can start a scuffle.' },
    ghost: { label: 'Ghost', icon: '👻', desc: 'So low-key people forget they are there; they appear right next to someone and make them jump.', sys: 'Pops up beside people (and you) and startles them; on court, defenders lose track of them.' },
    gossip: { label: 'Gossip', icon: '👂', desc: 'Eavesdrops on everything and spreads it.', sys: 'Overhears conversations nearby and spreads them twice as fast.' },
    wary: { label: 'Wary', icon: '🛡️', desc: 'Slow to trust anyone; warmth has to be earned over time.', sys: 'Bonds grow at half speed and drop twice as fast.' },
    introvert: { label: 'Introvert', icon: '🌙', desc: 'Avoids crowds, recharges alone, leaves big groups early.', sys: 'Hangs out in quiet spots, avoids groups, slips away from big conversations.' },
    extrovert: { label: 'Social butterfly', icon: '🦋', desc: 'Loves people, joins every group, talks to strangers first.', sys: 'Walks up to you and others on their own; joins nearby groups.' },
    glutton: { label: 'Bottomless stomach', icon: '🍔', desc: 'Always hungry; eats absurd amounts.', sys: 'Spends breaks at the cafeteria, konbini or Maji Burger.' },
    sleepy: { label: 'Sleepyhead', icon: '💤', desc: 'Naps anywhere, slow in the morning.', sys: 'Naps on benches and the roof; late in the morning.' },
    punctual: { label: 'Punctual', icon: '⏰', desc: 'Always on time and hates lateness.', sys: 'Always early; likes you less if you are late to practice.' },
    late: { label: 'Always late', icon: '🏃', desc: 'Never on time for anything.', sys: 'Shows up late to class and practice.' },
    prankster: { label: 'Prankster', icon: '🃏', desc: 'Pulls pranks on people for fun.', sys: 'Pranks people around them now and then.' },
    mute: { label: 'Silent', icon: '🤐', desc: 'Never speaks out loud — only expressions and gestures (write only *actions*).', sys: 'Only ever answers with actions.' },
    puns: { label: 'Pun machine', icon: '😑', desc: 'Cannot stop making terrible puns.', sys: 'Drops puns in idle chatter.' },
    clutch: { label: 'Clutch', icon: '❄️', desc: 'Gets scarier and sharper when the game is on the line.', sys: 'Shoots better in the last two minutes of close games.' },
    dogfear: { label: 'Afraid of dogs', icon: '🐕', desc: 'Absolutely terrified of dogs, even tiny ones.', sys: 'Panics and runs when a dog is near.' },
    dog: { label: 'Dog', icon: '🐾', desc: 'A small dog. Barks, wags, follows its person.', sys: 'Follows its owner around.' },
    workhorse: { label: 'Workaholic', icon: '💪', desc: 'Stays late to train, first in the gym.', sys: 'Practices alone in the gym after training.' },
    lazy: { label: 'Lazy', icon: '🛋️', desc: 'Cuts corners and skips when he can.', sys: 'Sometimes skips practice; less hustle on court.' },
    competitive: { label: 'Competitive', icon: '⚔️', desc: 'Cannot refuse a challenge.', sys: 'Always accepts a 1-on-1; fired up by rivals.' },
    proud: { label: 'Proud', icon: '👑', desc: 'Hates losing face, never apologises first.', sys: 'Rarely backs down in arguments.' },
    kind: { label: 'Kind', icon: '🌸', desc: 'Helps people and forgives quickly.', sys: 'Bonds drop half as fast.' },
    protective: { label: 'Protective', icon: '🫂', desc: 'Jumps in when friends are threatened.', sys: 'Joins fights on their friends\' side.' },
    coward: { label: 'Timid', icon: '🐭', desc: 'Avoids conflict, panics under pressure, runs from fights.', sys: 'Flees fights; startled easily.' },
    tough: { label: 'Tough', icon: '🪨', desc: 'Fights back and is hard to scare.', sys: 'Hits harder and never runs from a fight.' },
    flirt: { label: 'Flirt', icon: '💘', desc: 'Compliments everyone, charming on purpose.', sys: 'Says sweet things to people now and then.' },
    tsundere: { label: 'Tsundere', icon: '😤', desc: 'Mean on the outside, soft inside; never admits caring.', sys: 'Their warmth shows up as insults.' },
    oblivious: { label: 'Oblivious', icon: '❓', desc: 'Misses social cues completely.', sys: 'Doesn\'t notice rumors or moods.' },
    superstitious: { label: 'Superstitious', icon: '🔮', desc: 'Lives by the morning horoscope and carries a lucky item every day.', sys: 'Mood depends on the daily horoscope.' },
    analyst: { label: 'Analyst', icon: '📊', desc: 'Reads bodies and numbers at a glance — can read anyone\'s stats by looking at them.', sys: 'Can read your radar out loud.' },
    badcook: { label: 'Kitchen hazard', icon: '☠️', desc: 'Their cooking is a biohazard, and they love making it for people.', sys: 'Offers food that hurts.' },
    clumsy: { label: 'Clumsy', icon: '🍌', desc: 'Trips over nothing.', sys: 'Trips now and then.' },
    nightowl: { label: 'Night owl', icon: '🦉', desc: 'Up late, wrecked in the morning.', sys: 'Out late in town; groggy before noon.' },
    leader: { label: 'Leader', icon: '📣', desc: 'People listen when they talk.', sys: 'Teammates follow their calls more.' },
    airhead: { label: 'Airhead', icon: '☁️', desc: 'Spacey, forgets things, laughs at odd moments.', sys: 'Forgets small things.' },
    rival: { label: 'Rival-seeker', icon: '🎯', desc: 'Hunts for strong opponents and challenges them.', sys: 'Challenges strong players on sight.' },
    snacks: { label: 'Snack fiend', icon: '🍬', desc: 'Never without a bag of snacks; grumpy without them.', sys: 'Lives at the konbini.' },
    polite: { label: 'Polite', icon: '🙇', desc: 'Formal and respectful to everyone.', sys: 'Never rude first.' },
    deadpan: { label: 'Deadpan', icon: '😐', desc: 'Almost no facial expression; says wild things with a straight face.', sys: '—' },
    teamfirst: { label: 'Team first', icon: '🤝', desc: 'Puts the team and the win above personal feelings — passes to whoever is open, even someone they dislike.', sys: 'Their bond or grudges barely change who they pass to.' },
    selfish: { label: 'Selfish', icon: '🙄', desc: 'Plays for himself; only passes to people he respects.', sys: 'Freezes out people he doesn\'t like or respect.' },
    model: { label: 'Celebrity', icon: '📸', desc: 'A teen model — fans recognise them in town.', sys: 'Fans crowd around them in town.' },
  };
  GK.hasTrait = (d, k) => !!(d && ((d.traits || []).includes(k) || (GK.edits && GK.edits[d.id] && (GK.edits[d.id].traits || []).includes(k))));
  GK.traitsOf = (d) => { const e = GK.edits && GK.edits[d.id]; return (e && Array.isArray(e.traits) ? e.traits : d.traits || []).filter((k) => GK.TRAITS[k]); };
  GK.traitText = (d) => GK.traitsOf(d).map((k) => `${GK.TRAITS[k].label} (${GK.TRAITS[k].desc})`).join('; ');

  // ---------------------------------------------------------------- team kits
  Object.assign(GK.TEAMS, {
    seirin: { id: 'seirin', name: 'Seirin High', jp: '誠凛高校', short: 'SEI', jersey: '#f4f2ec', trim: '#1a1a1e', shorts: '#f0eee8', num: '#c8202c', paint: 'rgba(200,32,44,0.5)', school: 'seirin' },
    seirinB: { id: 'seirinB', name: 'Seirin High (black)', jp: '誠凛高校', short: 'SEI', jersey: '#1a1a1e', trim: '#c8202c', shorts: '#18181c', num: '#f4f2ec', paint: 'rgba(30,30,34,0.55)', school: 'seirin' },
    kaijo: { id: 'kaijo', name: 'Kaijō High', jp: '海常高校', short: 'KAI', jersey: '#2a5ad8', trim: '#f4f4f4', shorts: '#2450c0', num: '#f4f4f4', paint: 'rgba(42,90,216,0.5)' },
    shutoku: { id: 'shutoku', name: 'Shūtoku High', jp: '秀徳高校', short: 'SHU', jersey: '#f4a020', trim: '#1a1a1a', shorts: '#e89418', num: '#1a1a1a', paint: 'rgba(244,160,32,0.5)' },
    too: { id: 'too', name: 'Tōō Academy', jp: '桐皇学園', short: 'TOO', jersey: '#24242a', trim: '#e8e8e8', shorts: '#1e1e24', num: '#e8e8e8', paint: 'rgba(36,36,42,0.55)' },
    yosen: { id: 'yosen', name: 'Yōsen High', jp: '陽泉高校', short: 'YOS', jersey: '#6a2a8a', trim: '#f4f4f4', shorts: '#5a2278', num: '#f4f4f4', paint: 'rgba(106,42,138,0.5)' },
    rakuzan: { id: 'rakuzan', name: 'Rakuzan High', jp: '洛山高校', short: 'RAK', jersey: '#f4f4f4', trim: '#2a8a4a', shorts: '#eeeeee', num: '#2a8a4a', paint: 'rgba(42,138,74,0.45)' },
    random: { id: 'random', name: 'Ryūmon High', jp: '竜門高校', short: 'RYU', jersey: '#1d2b5a', trim: '#e8b830', shorts: '#1a2550', num: '#e8b830', paint: 'rgba(29,43,90,0.5)' },
  });

  // ---------------------------------------------------------------- Seirin High's basketball club
  // (ratings 0-99 for matches; radar is derived from them. persona = what the AI is told; bio = the info screen)
  const S = (id, name, jp, num, pos, r, preset, x) => Object.assign(P(id, name, jp, num, pos, r, preset, x), { school: 'seirin' });
  GK.ROSTER_SEIRIN = [
    S('kuroko', 'Tetsuya Kuroko', '黒子 テツヤ', 11, 'PG', { three: 18, mid: 22, finish: 30, dunk: 0, ft: 44, pass: 98, handle: 62, speed: 66, accel: 70, stamina: 38, strength: 36, jump: 48, perD: 52, intD: 36, steal: 90, block: 18, rebound: 28, iq: 94, height: 168 }, 'coldPro',
      { skin: '#f8e0c8', hair: '#8cc8ee', hairStyle: 'shaggy', eye: '#7ab8e8', triggers: ['playmaker'], traits: ['ghost', 'polite', 'deadpan', 'kind', 'teamfirst'], sp: 'direct', playstyle: 'phantom', lines: 'quiet', year: 1, cls: '1-B', trust: 0.5, zoneAware: false,
        persona: 'First-year "phantom sixth man" from the Generation of Miracles\' old school. Pale, quiet, polite, almost no expression; so low-presence that people forget he is there and jump when he speaks. Cannot shoot to save his life but passes like no one else. Loves vanilla milkshakes from Maji Burger. Says blunt things in a calm voice.',
        bio: 'The quiet first-year nobody notices — until the ball is already in your hands. Owns a husky puppy, Nigō.' }),
    S('kagami', 'Taiga Kagami', '火神 大我', 10, 'PF', { three: 60, mid: 70, finish: 86, dunk: 94, ft: 64, pass: 58, handle: 74, speed: 84, accel: 86, stamina: 84, strength: 94, jump: 98, perD: 78, intD: 74, steal: 70, block: 82, rebound: 82, iq: 56, height: 190 }, 'hothead',
      { skin: '#ecc29c', hair: '#a8222a', hairStyle: 'spiky', eye: '#c8202c', triggers: ['ace'], traits: ['hotheaded', 'glutton', 'competitive', 'dogfear', 'rival'], sp: 'meteor', playstyle: 'runner', lines: 'hothead', year: 1, cls: '1-B', trust: 0.4,
        persona: 'First-year ace who grew up in the US. Dark red hair with black roots, split eyebrows, huge jumper. Blunt, hot-headed, loud, competitive, eats mountains of burgers, terrified of dogs. Speaks rough, informal Japanese and sometimes slips into English. Wants to beat the Generation of Miracles.',
        bio: 'Back from America with a jump that touches the top of the board. Lives alone, cooks well, eats for five.' }),
    S('hyuga', 'Junpei Hyūga', '日向 順平', 4, 'SG', { three: 84, mid: 78, finish: 64, dunk: 20, ft: 82, pass: 62, handle: 64, speed: 70, accel: 70, stamina: 74, strength: 66, jump: 62, perD: 66, intD: 56, steal: 60, block: 40, rebound: 50, iq: 74, height: 178 }, 'floorGeneral',
      { skin: '#ecc29c', hair: '#151215', hairStyle: 'neat', eye: '#3a2a1a', glasses: true, triggers: ['ace'], traits: ['clutch', 'leader', 'proud', 'tsundere', 'teamfirst'], playstyle: 'catchShoot', lines: 'captain', year: 2, cls: '2-B', captain: true, trust: 0.45,
        persona: 'Second-year captain and three-point shooter, glasses, short black hair. Strict, quick to yell, secretly caring; in clutch time his personality flips and he gets cold and scary. Collects Sengoku warlord figurines. Childhood friend of the coach Riko.',
        bio: 'The captain. Clutch shooter; glasses; a warlord-figurine collector who will deny it.' }),
    S('izuki', 'Shun Izuki', '伊月 俊', 5, 'PG', { three: 66, mid: 66, finish: 60, pass: 84, handle: 80, speed: 76, accel: 78, stamina: 72, strength: 52, jump: 60, perD: 70, intD: 50, steal: 82, block: 30, rebound: 40, iq: 86, height: 174 }, 'floorGeneral',
      { skin: '#f0c8a0', hair: '#151215', hairStyle: 'shaggy', eye: '#2a2a3a', triggers: ['playmaker'], traits: ['puns', 'polite', 'kind', 'teamfirst'], sp: 'press', playstyle: 'general', lines: 'captain', year: 2, cls: '2-C', trust: 0.5,
        persona: 'Second-year point guard with the "Eagle Eye" (sees the whole court from above). Calm, handsome, composed — and constantly makes terrible puns (that he writes down in a notebook), which the captain hates.',
        bio: 'The point guard with an eagle\'s view of the court and a notebook of awful puns.' }),
    S('mitobe', 'Rinnosuke Mitobe', '水戸部 凛之助', 6, 'C', { three: 30, mid: 56, finish: 70, dunk: 50, ft: 66, pass: 60, handle: 46, speed: 60, accel: 58, stamina: 76, strength: 76, jump: 66, perD: 64, intD: 76, steal: 52, block: 66, rebound: 72, iq: 70, height: 186 }, 'gentleGiant',
      { skin: '#ecc29c', hair: '#151215', hairStyle: 'short', eye: '#2a1c14', triggers: ['defender'], traits: ['mute', 'kind', 'protective', 'teamfirst'], playstyle: 'stay', lines: 'quiet', year: 2, cls: '2-A', trust: 0.55,
        persona: 'Second-year center who NEVER speaks — only gestures, nods and expressions (Koganei interprets for him). Gentle, motherly, the oldest of many siblings; reliable hook shot and stubborn defense.',
        bio: 'Never says a word. Takes care of everyone anyway.' }),
    S('kiyoshi', 'Teppei Kiyoshi', '木吉 鉄平', 7, 'C', { three: 40, mid: 68, finish: 82, dunk: 70, ft: 70, pass: 82, handle: 72, speed: 62, accel: 60, stamina: 70, strength: 90, jump: 72, perD: 70, intD: 84, steal: 58, block: 76, rebound: 86, iq: 84, height: 193 }, 'gentleGiant',
      { skin: '#e8b48a', hair: '#5a3a22', hairStyle: 'short', eye: '#5a3a22', triggers: ['playmaker'], traits: ['airhead', 'kind', 'leader', 'tough', 'teamfirst'], sp: 'wall', playstyle: 'hiPost', lines: 'giant', year: 2, cls: '2-A', trust: 0.5, injured: true,
        persona: 'Second-year center, the "Iron Heart" — founder of Seirin\'s basketball club. Huge hands (can choose to pass or shoot at the last moment), laid-back airhead who says odd old-man things, smiles through everything, unshakeable. Has been in hospital with a knee injury.',
        bio: 'The club\'s founder and its iron heart. Currently in hospital with a knee injury — he\'ll be back.' }),
    S('koganei', 'Shinji Koganei', '小金井 慎二', 8, 'SF', { three: 58, mid: 62, finish: 62, pass: 60, handle: 62, speed: 72, accel: 72, stamina: 74, strength: 54, jump: 64, perD: 60, intD: 52, steal: 60, block: 40, rebound: 50, iq: 62, height: 175 }, 'workhorse',
      { skin: '#f0c8a0', hair: '#6a4228', hairStyle: 'short', eye: '#3a2a1a', triggers: [], traits: ['extrovert', 'prankster', 'teamfirst'], playstyle: 'offBall', lines: 'rookie', year: 2, cls: '2-A', trust: 0.6,
        persona: 'Second-year forward with a cat-like mouth; cheerful, chatty, a jack of all trades who picks things up fast but masters none. Mitobe\'s best friend and interpreter.',
        bio: 'Cat-mouthed, cheerful, good at everything and great at nothing. Speaks for Mitobe.' }),
    S('tsuchida', 'Satoshi Tsuchida', '土田 聡史', 9, 'PF', { three: 30, mid: 52, finish: 62, pass: 54, handle: 46, speed: 62, accel: 60, stamina: 72, strength: 66, jump: 66, perD: 58, intD: 66, steal: 50, block: 54, rebound: 74, iq: 62, height: 176 }, 'workhorse',
      { skin: '#e8b48a', hair: '#1c1a1e', hairStyle: 'buzz', eye: '#2a1c14', triggers: [], traits: ['kind', 'polite', 'teamfirst'], sp: 'tipout', playstyle: 'energy', lines: 'quiet', year: 2, cls: '2-C', trust: 0.55,
        persona: 'Second-year power forward, calm, kind, a little plain; a rebounder. The only one on the team with a girlfriend, which the others never let go.',
        bio: 'Calm rebounder. Has a girlfriend (the team is still jealous).' }),
    S('furihata', 'Kōki Furihata', '降旗 光樹', 12, 'PG', { three: 50, mid: 52, finish: 52, pass: 62, handle: 62, speed: 68, accel: 70, stamina: 64, strength: 44, jump: 54, perD: 54, intD: 40, steal: 54, block: 24, rebound: 32, iq: 56, height: 170 }, 'nervousRookie',
      { skin: '#f0c8a0', hair: '#6a4228', hairStyle: 'short', eye: '#5a3a22', triggers: [], traits: ['coward', 'kind', 'teamfirst'], playstyle: 'tempo', lines: 'rookie', year: 1, cls: '1-B', trust: 0.65,
        persona: 'First-year point guard, nervous and easily scared (like a chihuahua), honest and kind. Gets terrified of strong opponents but tries anyway.',
        bio: 'A nervous first-year who keeps showing up anyway.' }),
    S('fukuda', 'Hiroshi Fukuda', '福田 寛', 13, 'C', { three: 26, mid: 48, finish: 58, pass: 48, handle: 42, speed: 58, accel: 56, stamina: 66, strength: 64, jump: 60, perD: 52, intD: 62, steal: 44, block: 52, rebound: 64, iq: 52, height: 178 }, 'workhorse',
      { skin: '#e8b48a', hair: '#2a1e18', hairStyle: 'neat', eye: '#2a1c14', triggers: [], traits: ['competitive'], playstyle: 'energy', lines: 'rookie', year: 1, cls: '1-C', trust: 0.6,
        persona: 'First-year big man, earnest and a bit gruff, wants to prove himself to the upperclassmen.',
        bio: 'An earnest first-year big who wants minutes.' }),
    S('kawahara', 'Kōichi Kawahara', '河原 浩一', 15, 'SF', { three: 54, mid: 54, finish: 56, pass: 50, handle: 50, speed: 64, accel: 64, stamina: 68, strength: 56, jump: 60, perD: 54, intD: 48, steal: 50, block: 34, rebound: 46, iq: 54, height: 175 }, 'workhorse',
      { skin: '#e8b48a', hair: '#2a1e18', hairStyle: 'buzz', eye: '#2a1c14', triggers: [], traits: ['extrovert', 'teamfirst'], playstyle: 'catchShoot', lines: 'rookie', year: 1, cls: '1-A', trust: 0.6,
        persona: 'First-year forward with a buzz cut, upbeat and friendly, the mood-maker of the first-years.',
        bio: 'Buzz-cut first-year. Always in a good mood.' }),
  ];
  // the coach and the dog (not players)
  GK.SEIRIN_STAFF = {
    riko: { id: 'riko', name: 'Riko Aida', jp: '相田 リコ', role: 'coach', year: 2, cls: '2-B', gender: 'f',
      look: { skin: '#f4d2b2', hair: '#5a3a22', hairStyle: 'bob', eye: '#5a3a22', fem: true, h: 156, outfit: 'sailor' },
      traits: ['analyst', 'badcook', 'leader', 'punctual', 'hotheaded'],
      persona: 'Second-year girl and the head COACH of Seirin\'s basketball club. Short brown hair. Daughter of a sports trainer: reads anyone\'s physical stats just by looking at their bare body (and loves doing it). Cheerful, strict, terrifying when angry, sets brutal training menus; a catastrophic cook who insists on cooking for the team; sensitive about her flat chest. Childhood friend of Hyūga.',
      bio: 'Seirin\'s coach — a second-year who can read your stats at a glance and will double your training menu if you complain.' },
    nigo: { id: 'nigo', name: 'Nigō', jp: '2号', role: 'dog', look: { dog: true }, traits: ['dog'], owner: 'kuroko',
      persona: 'Tetsuya No. 2 — a small husky puppy with eyes exactly like Kuroko\'s. The club\'s mascot. Can only bark, wag and do dog things.', bio: 'The club dog. Has Kuroko\'s eyes.' },
  };

  // ---------------------------------------------------------------- the other schools' stars (the Generation of Miracles & co.)
  const X = (id, school, name, jp, num, pos, r, preset, x) => Object.assign(P(id, name, jp, num, pos, r, preset, x), { school, star: true });
  GK.STARS = [
    X('kise', 'kaijo', 'Ryōta Kise', '黄瀬 涼太', 7, 'SF', { three: 80, mid: 84, finish: 88, dunk: 84, ft: 80, pass: 76, handle: 86, speed: 90, accel: 90, stamina: 80, strength: 78, jump: 88, perD: 82, intD: 66, steal: 80, block: 66, rebound: 66, iq: 84, height: 189 }, 'scorer',
      { skin: '#f4d2b2', hair: '#f0d040', hairStyle: 'short', eye: '#e8b830', triggers: ['ace'], traits: ['flirt', 'extrovert', 'model', 'competitive'], sp: 'mirror', playstyle: 'copycat', lines: 'cold',
        persona: 'Kaijō\'s ace, Generation of Miracles. Blond teen model, cheerful, flirty and dramatic; copies any move he sees. Adds "-cchi" to the names of people he respects. Adores Kuroko and calls him Kurokocchi.' }),
    X('kasamatsu', 'kaijo', 'Yukio Kasamatsu', '笠松 幸男', 4, 'PG', { three: 76, mid: 74, finish: 72, pass: 82, handle: 82, speed: 82, accel: 82, perD: 76, steal: 74, iq: 84, height: 178 , strength: 64}, 'floorGeneral',
      { skin: '#ecc29c', hair: '#151215', hairStyle: 'short', eye: '#2a3a5a', triggers: ['playmaker'], traits: ['leader', 'hotheaded', 'coward', 'teamfirst'], playstyle: 'tempo', lines: 'captain',
        persona: 'Kaijō\'s captain and point guard. Serious, kicks Kise when he slacks off; completely flustered and speechless around girls.' }),
    X('midorima', 'shutoku', 'Shintarō Midorima', '緑間 真太郎', 6, 'SG', { three: 99, mid: 88, finish: 70, dunk: 50, ft: 94, pass: 70, handle: 76, speed: 80, accel: 78, stamina: 82, strength: 74, jump: 84, perD: 82, intD: 66, steal: 66, block: 70, rebound: 66, iq: 88, height: 195 }, 'coldPro',
      { skin: '#f0c8a0', hair: '#2a8a4a', hairStyle: 'neat', eye: '#2a8a4a', glasses: true, triggers: ['ace'], traits: ['superstitious', 'tsundere', 'proud', 'workhorse'], sp: 'logo', playstyle: 'deep', lines: 'cold',
        persona: 'Shūtoku\'s ace shooter, Generation of Miracles. Green hair, glasses, taped fingers. Hits threes from anywhere on the court. Follows the Oha-Asa horoscope religiously and always carries the day\'s lucky item. Tsundere; ends sentences with "nanodayo".' }),
    X('takao', 'shutoku', 'Kazunari Takao', '高尾 和成', 10, 'PG', { three: 70, mid: 70, finish: 70, pass: 84, handle: 80, speed: 82, accel: 82, perD: 76, steal: 80, iq: 84, height: 176 , strength: 62}, 'floorGeneral',
      { skin: '#f0c8a0', hair: '#151215', hairStyle: 'shaggy', eye: '#3a4a6a', triggers: ['playmaker'], traits: ['extrovert', 'prankster', 'teamfirst'], sp: 'press', playstyle: 'general', lines: 'captain',
        persona: 'Shūtoku\'s point guard with the "Hawk Eye". Laughs at everything (especially Midorima), friendly, teasing, pulls Midorima around in a rickshaw.' }),
    X('aomine', 'too', 'Daiki Aomine', '青峰 大輝', 5, 'PF', { three: 80, mid: 92, finish: 97, dunk: 96, ft: 74, pass: 74, handle: 97, speed: 97, accel: 98, stamina: 90, strength: 92, jump: 94, perD: 92, intD: 80, steal: 90, block: 80, rebound: 80, iq: 86, height: 192 }, 'lazyTalent',
      { skin: '#a8724a', hair: '#1f2a5a', hairStyle: 'short', eye: '#2a4aa8', triggers: ['ace', 'emperor'], traits: ['lazy', 'proud', 'rival', 'sleepy', 'selfish'], sp: 'formless', playstyle: 'wild', lines: 'cold',
        persona: 'Tōō\'s ace, Generation of Miracles. Tanned, dark-blue hair, bored and arrogant: "the only one who can beat me is me". Skips practice to nap on the roof, reads gravure magazines, plays streetball. Formless, unpredictable shots.' }),
    X('momoi', 'too', 'Satsuki Momoi', '桃井 さつき', 0, 'G', { three: 40, pass: 60, handle: 50, iq: 96, height: 162 }, 'coldPro',
      { skin: '#f8dcc0', hair: '#f08ab8', hairStyle: 'long', eye: '#e86a9a', fem: true, triggers: [], traits: ['analyst', 'extrovert', 'badcook'], playstyle: 'tempo', lines: 'rookie', manager: true,
        persona: 'Tōō\'s manager and data analyst, long pink hair. Bubbly, smart, has a huge crush on Kuroko ("Tetsu-kun!"); Aomine\'s childhood friend who nags him. Predicts players\' moves from data. Also a terrible cook.' }),
    X('murasakibara', 'yosen', 'Atsushi Murasakibara', '紫原 敦', 9, 'C', { three: 40, mid: 70, finish: 94, dunk: 96, ft: 66, pass: 66, handle: 70, speed: 80, accel: 78, stamina: 76, strength: 98, jump: 90, perD: 84, intD: 98, steal: 70, block: 99, rebound: 96, iq: 78, height: 208 }, 'lazyTalent',
      { skin: '#f0c8a0', hair: '#7a4ab8', hairStyle: 'long', eye: '#7a4ab8', triggers: ['defender'], traits: ['snacks', 'lazy', 'sleepy', 'proud'], sp: 'nofly', playstyle: 'anchor', lines: 'cold',
        persona: 'Yōsen\'s giant center, Generation of Miracles (2m08). Long purple hair, always eating snacks, childish and lazy, speaks in a drawl; says he hates basketball but crushes everyone in the paint. Threatens to "crush" people.' }),
    X('himuro', 'yosen', 'Tatsuya Himuro', '氷室 辰也', 12, 'SG', { three: 82, mid: 86, finish: 82, pass: 74, handle: 86, speed: 82, accel: 82, perD: 76, steal: 74, iq: 84, height: 183 , strength: 72}, 'coldPro',
      { skin: '#f4d2b2', hair: '#151215', hairStyle: 'hime', eye: '#3a3a4a', triggers: ['ace'], traits: ['polite', 'proud', 'flirt'], playstyle: 'slasher', lines: 'cold',
        persona: 'Yōsen\'s shooting guard, black hair over one eye, a mole under it. Elegant, polite, quietly intense; grew up in the US with Kagami — his "brother", wears the matching ring. Mirage Shot.' }),
    X('akashi', 'rakuzan', 'Seijūrō Akashi', '赤司 征十郎', 4, 'PG', { three: 86, mid: 90, finish: 88, dunk: 70, ft: 92, pass: 96, handle: 98, speed: 90, accel: 92, stamina: 86, strength: 66, jump: 82, perD: 94, intD: 70, steal: 96, block: 60, rebound: 60, iq: 99, height: 173 }, 'coldPro',
      { skin: '#f4d2b2', hair: '#c8202c', hairStyle: 'neat', eye: '#c8202c', triggers: ['emperor', 'playmaker'], traits: ['leader', 'proud', 'polite'], sp: 'ankle', playstyle: 'general', lines: 'cold',
        persona: 'Rakuzan\'s captain, captain of the Generation of Miracles. Red hair; calm, absolute, unnervingly polite: "I am absolute." His Emperor Eye sees the future of a move and breaks ankles. Plays shogi; never loses.' }),
  ];
  // ---------------------------------------------------------------- guest team: Shōhoku (Slam Dunk)
  GK.TEAMS.shohoku = { id: 'shohoku', name: 'Shōhoku High', jp: '湘北高校', short: 'SHO', jersey: '#c8202c', trim: '#f4f4f4', shorts: '#c01c28', num: '#f4f4f4', paint: 'rgba(200,32,44,0.5)' };
  const SH = (id, name, jp, num, pos, r, preset, x) => Object.assign(P(id, name, jp, num, pos, r, preset, x), { school: 'shohoku' });
  GK.ROSTER_SHOHOKU = [
    SH('sakuragi', 'Hanamichi Sakuragi', '桜木 花道', 10, 'PF', { three: 18, mid: 40, finish: 64, dunk: 84, ft: 40, pass: 44, handle: 50, speed: 86, accel: 88, stamina: 96, strength: 86, jump: 97, perD: 70, intD: 78, steal: 60, block: 82, rebound: 97, iq: 40, height: 188 }, 'hothead', { skin: '#ecc29c', hair: '#c8202c', hairStyle: 'slick', eye: '#3a2a1a', triggers: ['defender'], traits: ['hotheaded', 'proud', 'competitive', 'oblivious'], playstyle: 'hustler', sp: 'tipout', lines: 'hothead', persona: 'A self-proclaimed "basketball genius" beginner with red hair and absurd athleticism; loud, cocky, a former delinquent, rebounding monster. Calls himself the Tensai.' }),
    SH('rukawa', 'Kaede Rukawa', '流川 楓', 11, 'SF', { three: 74, mid: 86, finish: 90, dunk: 86, ft: 76, pass: 64, handle: 88, speed: 88, accel: 88, stamina: 70, strength: 70, jump: 88, perD: 80, intD: 66, steal: 72, block: 66, rebound: 66, iq: 78, height: 187 }, 'coldPro', { skin: '#f4d2b2', hair: '#151215', hairStyle: 'shaggy', eye: '#2a2a3a', triggers: ['ace'], traits: ['sleepy', 'proud', 'selfish', 'deadpan'], playstyle: 'wild', sp: 'formless', lines: 'cold', persona: 'Shōhoku\'s super rookie: silent, cool, sleeps anywhere, wants to be the best in Japan. Rivals with Sakuragi, whom he calls an idiot.' }),
    SH('akagi', 'Takenori Akagi', '赤木 剛憲', 4, 'C', { three: 20, mid: 60, finish: 84, dunk: 88, ft: 64, pass: 56, handle: 44, speed: 60, accel: 58, stamina: 78, strength: 92, jump: 76, perD: 66, intD: 92, steal: 50, block: 92, rebound: 90, iq: 76, height: 197 }, 'floorGeneral', { skin: '#d8a07a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: ['defender'], traits: ['leader', 'teamfirst', 'tough'], playstyle: 'anchor', sp: 'nofly', lines: 'captain', captain: true, persona: 'The "Gorilla" captain. Huge, serious, dreams of a national title, punches Sakuragi on the head when he acts up.' }),
    SH('mitsui', 'Hisashi Mitsui', '三井 寿', 14, 'SG', { three: 94, mid: 82, finish: 66, ft: 88, pass: 66, handle: 70, speed: 72, accel: 72, stamina: 52, strength: 60, jump: 68, perD: 64, steal: 62, iq: 80, height: 184 }, 'scorer', { skin: '#ecc29c', hair: '#2a1e18', hairStyle: 'short', eye: '#3a2a1a', triggers: ['ace'], traits: ['clutch', 'proud'], playstyle: 'deep', sp: 'logo', lines: 'hothead', persona: 'Former MVP turned delinquent turned shooter again; low stamina, never gives up. "I\'m Mitsui, the man who never gives up!"' }),
    SH('miyagi', 'Ryōta Miyagi', '宮城 リョータ', 7, 'PG', { three: 58, mid: 62, finish: 72, pass: 82, handle: 90, speed: 94, accel: 94, stamina: 80, strength: 50, jump: 74, perD: 78, steal: 84, iq: 78, height: 168 }, 'floorGeneral', { skin: '#c88c62', hair: '#151215', hairStyle: 'slick', eye: '#2a1c14', triggers: ['playmaker'], traits: ['flirt', 'competitive'], playstyle: 'general', sp: 'press', lines: 'captain', persona: 'Tiny, blazing-fast point guard with an earring and slicked hair; cocky, devoted to the manager Ayako.' }),
    SH('kogure', 'Kiminobu Kogure', '木暮 公延', 5, 'SF', { three: 70, mid: 66, finish: 58, pass: 66, handle: 58, speed: 62, perD: 58, height: 178 }, 'workhorse', { skin: '#f0c8a0', hair: '#3a2a22', hairStyle: 'neat', eye: '#2a1c14', glasses: true, triggers: [], traits: ['kind', 'teamfirst'], playstyle: 'catchShoot', lines: 'quiet', persona: 'Kind vice-captain with glasses, Akagi\'s friend since middle school.' }),
    SH('yasuda', 'Yasuharu Yasuda', '安田 靖春', 6, 'PG', { pass: 62, handle: 62, speed: 66, height: 165 }, 'nervousRookie', { skin: '#f0c8a0', hair: '#2a1e18', hairStyle: 'short', eye: '#2a1c14', triggers: [], traits: ['kind'], playstyle: 'tempo', lines: 'rookie' }),
    SH('kakuta', 'Satoru Kakuta', '角田 悟', 13, 'C', { strength: 70, rebound: 66, height: 180 }, 'workhorse', { skin: '#e8b48a', hair: '#151215', hairStyle: 'buzz', eye: '#2a1c14', triggers: [], traits: [], playstyle: 'energy', lines: 'rookie' }),
  ];
  // a full team around a school's stars (the rest are generated)
  GK.makeSchoolTeam = function (schoolId, seed) {
    const base = GK.makeOpponents((seed || Date.now()) + schoolId.length * 97).map((d, i) => Object.assign(d, { id: schoolId + '_' + i }));
    const stars = GK.STARS.filter((s) => s.school === schoolId && !s.manager).map((s) => JSON.parse(JSON.stringify(s)));
    const out = base.filter((d) => d.id !== 'blue' && d.name !== 'BLUE');
    stars.forEach((s) => { const k = out.findIndex((d) => d.pos === s.pos || (s.pos === 'SF' && d.pos === 'F') || (s.pos === 'PF' && d.pos === 'F')); if (k >= 0) out[k] = s; else out.unshift(s); });
    return out.slice(0, 8);
  };
  GK.seirinRoster = () => GK.ROSTER_SEIRIN.map((d) => JSON.parse(JSON.stringify(d)));

  // ---------------------------------------------------------------- per-character edits applied to a roster entry
  // GK.edits[id] = { look: { skin, hair, hairStyle, eye, glasses, band, fem, h }, traits: [...], desc: '...' }
  GK.withEdits = function (d) {
    const e = GK.edits && GK.edits[d.id]; if (!e) return d;
    if (e.look) { ['skin', 'hair', 'hairStyle', 'eye', 'glasses', 'band', 'fem'].forEach((k) => { if (e.look[k] !== undefined) d[k] = e.look[k]; }); if (e.look.h && d.r) d.r.height = e.look.h; }
    if (Array.isArray(e.traits)) d.traits = e.traits.slice();
    if (e.desc) d.persona = (d.persona ? d.persona + ' ' : '') + 'Player\'s notes about them: ' + e.desc;
    return d;
  };
  // a story/look object (skin, hair…) with the edits on top
  GK.lookWithEdits = function (id, L) { const e = GK.edits && GK.edits[id] && GK.edits[id].look; if (!e) return L; const o = Object.assign({}, L, e); delete o.key; GK.sprites.lookKey(o); return o; };
})(window.GK);
(function (GK) {
  // ---------------------------------------------------------------- rosters by team key (quick match / story)
  const clone = (d) => JSON.parse(JSON.stringify(d));
  GK.rosterFor = function (key, seed) {
    if (key === 'home') return GK.ROSTER_HOME.map(clone);
    if (key === 'seirin' || key === 'seirinB') return GK.seirinRoster();
    if (key === 'shohoku') return GK.ROSTER_SHOHOKU.map(clone);
    if (key === 'away') return GK.makeOpponents(seed);
    if (key === 'random') return GK.makeOpponents(seed).filter((d) => d.id !== 'blue');
    if (GK.STARS.some((s) => s.school === key)) return GK.makeSchoolTeam(key, seed);
    return GK.makeOpponents(seed);
  };
  // a made-up school with its own colours
  const NAMES = [['Kirisaki Daichi', '霧崎第一', 'KIR'], ['Seihō High', '正邦高校', 'SEH'], ['Shinkyō Academy', '新協学園', 'SHK'], ['Meisei High', '明成高校', 'MEI'], ['Jōsei High', '城西高校', 'JOS'], ['Senshinkan', '泉真館', 'SEN'], ['Fukuda Sōgō', '福田総合', 'FUK'], ['Tōhoku Gakuin', '東北学院', 'THK'], ['Kotobuki High', '寿高校', 'KOT'], ['Ryūmon High', '竜門高校', 'RYU']];
  const KITS = [['#1d2b5a', '#e8b830'], ['#2a6a3a', '#f4f4f4'], ['#7a1a2a', '#f4e4c8'], ['#f4f4f4', '#2a5ad8'], ['#3a3a3a', '#e86a2a'], ['#e8e0d0', '#7a2a8a'], ['#2a8aa8', '#ffffff'], ['#c8a020', '#1a1a1a']];
  GK.randomTeamDef = function (seed) {
    const r = GK.seeded((seed || Date.now()) + 17), nm = NAMES[Math.floor(r() * NAMES.length)], k = KITS[Math.floor(r() * KITS.length)];
    return { id: 'random', name: nm[0], jp: nm[1], short: nm[2], jersey: k[0], trim: k[1], shorts: GK.shade(k[0], 0.92), num: k[1], paint: k[0] + '88' };
  };
  // the picker's list (label, key)
  GK.TEAM_CHOICES = [['Kōyō Gakuen', 'home'], ['Seirin High', 'seirin'], ['Seirin (black kit)', 'seirinB'], ['Ryūmon (with BLUE)', 'away'], ['Random school', 'random'], ['Kaijō (Kise)', 'kaijo'], ['Shūtoku (Midorima)', 'shutoku'], ['Tōō (Aomine)', 'too'], ['Yōsen (Murasakibara)', 'yosen'], ['Rakuzan (Akashi)', 'rakuzan'], ['Shōhoku (guests)', 'shohoku']];
})(window.GK);
