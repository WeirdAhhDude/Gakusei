// Gakusei — data: FIBA court geometry, teams, players (ratings + "brains"), tactics and voice lines.
// Everything a future AI layer will pick from lives here as plain data: brain presets and tactic patterns.
'use strict';
(function (GK) {
  // ---------------------------------------------------------------- the court (FIBA, metres)
  // x runs along the length (0..28), y across the width (0..15). Hoops at both ends.
  const C = (GK.COURT = {
    L: 28, W: 15,
    hoopX: [1.575, 26.425], hoopY: 7.5, rimZ: 3.05, rimR: 0.225, boardX: [1.2, 26.8],
    three: 6.75, cornerY: 0.9,          // 3pt arc radius, straight corner lines 0.9 m in from the sidelines
    keyLen: 5.8, keyW: 4.9, ftR: 1.8,   // the key (lane) and free-throw circle
    restricted: 1.25,                   // no-charge semicircle
    centerR: 1.8,
  });
  C.hoop = (side) => ({ x: C.hoopX[side], y: C.hoopY }); // side 0 = left hoop, 1 = right hoop
  C.inBounds = (x, y) => x > (C.half ? C.L / 2 : 0) && x < C.L && y > 0 && y < C.W; // half court: the far half is out
  C.distHoop = (x, y, side) => Math.hypot(x - C.hoopX[side], y - C.hoopY);
  // 3 points: outside the 6.75 m arc, or in the corners outside the straight lines 0.9 m from the sidelines
  C.isThree = (x, y, side) => y < C.cornerY || y > C.W - C.cornerY || Math.hypot(x - C.hoopX[side], y - C.hoopY) > C.three;
  C.inKey = (x, y, side) => (side === 0 ? x < C.keyLen : x > C.L - C.keyLen) && Math.abs(y - C.hoopY) < C.keyW / 2;
  C.inRestricted = (x, y, side) => C.distHoop(x, y, side) < C.restricted;
  C.frontcourt = (x, side) => (side === 1 ? x > C.L / 2 : x < C.L / 2); // the half you attack

  // ---------------------------------------------------------------- brains
  // 0..1 personality traits. A future AI pass can pick or nudge these before / during a game.
  GK.BRAIN_PRESETS = {
    floorGeneral: { greed: 0.25, discipline: 0.9, aggression: 0.45, hustle: 0.7, composure: 0.8, iq: 0.85, ego: 0.3, temper: 0.2 },
    scorer: { greed: 0.8, discipline: 0.45, aggression: 0.55, hustle: 0.6, composure: 0.6, iq: 0.6, ego: 0.8, temper: 0.6 },
    hothead: { greed: 0.65, discipline: 0.3, aggression: 0.85, hustle: 0.75, composure: 0.35, iq: 0.5, ego: 0.7, temper: 0.9 },
    workhorse: { greed: 0.2, discipline: 0.75, aggression: 0.6, hustle: 0.95, composure: 0.6, iq: 0.6, ego: 0.2, temper: 0.3 },
    gentleGiant: { greed: 0.3, discipline: 0.7, aggression: 0.3, hustle: 0.6, composure: 0.55, iq: 0.55, ego: 0.25, temper: 0.15 },
    coldPro: { greed: 0.45, discipline: 0.6, aggression: 0.45, hustle: 0.5, composure: 0.9, iq: 0.75, ego: 0.55, temper: 0.1 },
    lazyTalent: { greed: 0.55, discipline: 0.25, aggression: 0.3, hustle: 0.25, composure: 0.7, iq: 0.7, ego: 0.6, temper: 0.3 },
    nervousRookie: { greed: 0.15, discipline: 0.8, aggression: 0.35, hustle: 0.8, composure: 0.2, iq: 0.45, ego: 0.1, temper: 0.2 },
    bot: { greed: 0.45, discipline: 0.6, aggression: 0.5, hustle: 0.6, composure: 0.5, iq: 0.55, ego: 0.4, temper: 0.4 },
  };
  // team-wide patterns the coach / players / (later) the AI switch between
  GK.TACTICS = {
    offense: {
      motion: { label: 'Motion (share the ball)', passBias: 0.15, pace: 0.5, screens: 0.4 },
      pnr: { label: 'Pick & roll', passBias: 0.05, pace: 0.5, screens: 0.85 },
      iso: { label: 'Isolation (clear out)', passBias: -0.25, pace: 0.45, screens: 0.1 },
      inside: { label: 'Pound it inside', passBias: 0.1, pace: 0.4, screens: 0.3, inside: true },
      push: { label: 'Push the pace', passBias: 0, pace: 0.95, screens: 0.2 },
      slow: { label: 'Slow down, use the clock', passBias: 0.2, pace: 0.15, screens: 0.4 },
      feed: { label: 'Feed the hot hand', passBias: 0.1, pace: 0.5, screens: 0.4, feedUser: true },
    },
    defense: {
      man: { label: 'Man-to-man', sag: 0.5, pressure: 0.5, switchAll: false },
      pressure: { label: 'Tight pressure', sag: 0.15, pressure: 0.9, switchAll: false },
      pack: { label: 'Pack the paint', sag: 0.95, pressure: 0.3, switchAll: false },
      switch: { label: 'Switch everything', sag: 0.5, pressure: 0.5, switchAll: true },
    },
  };

  // ---------------------------------------------------------------- teams
  GK.TEAMS = {
    home: { id: 'home', name: 'Kōyō Gakuen', jp: '光陽学園', short: 'KOY', jersey: '#f2efe8', trim: '#b8232f', shorts: '#efeae0', num: '#b8232f', paint: 'rgba(184,35,47,0.55)' },
    away: { id: 'away', name: 'Ryūmon High', jp: '竜門高校', short: 'RYU', jersey: '#1d2b5a', trim: '#e8b830', shorts: '#1a2550', num: '#e8b830', paint: 'rgba(29,43,90,0.5)' },
  };

  // ratings 0-99. The player starts "solid, not a rookie" (high 60s / low 70s).
  const R = (o) => Object.assign({ three: 60, mid: 62, finish: 62, dunk: 30, ft: 68, pass: 62, handle: 62, speed: 66, accel: 66, stamina: 70, strength: 60, jump: 62, perD: 60, intD: 55, steal: 58, block: 45, rebound: 55, iq: 62, height: 182 }, o);
  const P = GK.mkPlayer = (id, name, jp, num, pos, ratings, preset, extra) => { const d = Object.assign({ id, name, jp, num, pos, r: R(ratings), brain: Object.assign({}, GK.BRAIN_PRESETS[preset], extra && extra.brain), preset, trust: 0.5, mood: 0.1, voice: 'normal', triggers: [], traits: [], playstyle: null, zoneAware: true }, extra || {}); d.brain.iq = Math.max(d.brain.iq, 0.64); return d; };
  // ---------------------------------------------------------------- TRIGGERS: what can put someone in the Zone (and nothing else)
  GK.TRIGGERS = {
    ace: { label: 'The Ace', how: 'Once adrenaline is maxed: score 6+ points and over 60% of the team\'s points' },
    defender: { label: 'The Defender', how: 'Once adrenaline is maxed: three blocks or steals in a row without fouling' },
    playmaker: { label: 'The Playmaker', how: 'Once adrenaline is maxed: three assists in a row without a turnover' },
    emperor: { label: 'The Emperor', how: 'Once adrenaline is maxed: drop two different defenders with dribble moves in one possession, then score or assist' },
  };
  GK.STYLES = GK.TRIGGERS; // the old name
  // ---------------------------------------------------------------- PLAYSTYLES: how someone actually plays (this drives the AI)
  // elite = for high-radar players (the special ones); common = solid role players
  GK.PLAYSTYLES = {
    phantom: { label: 'The Invisible Passer', tier: 'elite', desc: 'Moves quietly off the ball so nobody tracks him. Never holds it more than a fraction of a second — redirects passes to open teammates at angles nobody expects.' },
    anchor: { label: 'The Paint Anchor', tier: 'elite', desc: 'Planted near the hoop, barely leaves the key on defense. Long reach and a huge vertical: anything inside the paint gets swatted.' },
    copycat: { label: 'The Copycat', tier: 'elite', desc: 'Starts with average, balanced stats. As the game goes on he copies the strongest opponent — up to 70% of the gap on every stat.' },
    deep: { label: 'The Deep-Range Shooter', tier: 'elite', desc: 'Ignores the paint, sprints to spots far behind the arc. A slow, high-arcing windup: deadly if left open, vulnerable to an early closeout.' },
    wild: { label: 'The Unpredictable Scorer', tier: 'elite', desc: 'Erratic, rhythm-breaking dribbles, no playbook. Most dangerous off-balance: contested fadeaways and scoops from bizarre angles.' },
    general: { label: 'The Floor General', tier: 'elite', desc: 'Controls the tempo, calls for screens and directs traffic. Sharp, low crossovers that break ankles; on defense he steps into passing lanes before the ball is thrown.' },
    runner: { label: 'The Rim Runner', tier: 'elite', desc: 'Speed, vertical and hustle. Crashes the offensive boards, chases down fast breaks for blocks, finishes with heavy dunks.' },
    wall: { label: 'The Screen Setter', tier: 'elite', desc: 'A mobile wall: hard picks that free shooters, then an immediate roll. Grabs boards with one hand and fires the outlet before he lands.' },
    lock: { label: 'The Perimeter Lock', tier: 'elite', desc: 'Glued to the handler\'s hip from half court. Lateral quickness and hand-checks: forces pickups, drains stamina, runs out the shot clock.' },
    hustler: { label: 'The Second-Chance Hustler', tier: 'elite', desc: 'Low shooting, maximum effort and jump recovery. Boxes out bigger men forever and taps misses back out to reset the offense.' },
    catchShoot: { label: 'The Catch-and-Shoot Wing', tier: 'common', desc: 'Spaces the arc and stays in the passer\'s line of sight. Doesn\'t create off the dribble — but left open, knocks down set shots.' },
    pnrBig: { label: 'The Pick-and-Roll Big', tier: 'common', desc: 'Sets solid screens at the top of the key and rolls hard. No post moves: needs the guard to hit him in stride.' },
    tempo: { label: 'The Tempo Guard', tier: 'common', desc: 'Brings it up steadily and keeps things organised. Basic crossovers against pressure, safe entry passes, open mid-range when they sag.' },
    corner: { label: 'The Corner Specialist', tier: 'common', desc: 'Camps in the deep corners. Barely touches the ball until the defense collapses, then a rhythm three — or one pump fake and reset.' },
    energy: { label: 'The Energy Big', tier: 'common', desc: 'Boxes out, grabs defensive boards, runs the floor. All his points come from putbacks, fast breaks and drop-offs.' },
    slasher: { label: 'The Slasher', tier: 'common', desc: 'Attacks closeouts: when a defender rushes at him, two hard dribbles to the rim — a layup, or a kick-out when help comes.' },
    stay: { label: 'The Stay-In-Front Defender', tier: 'common', desc: 'Fundamentals over gambling: balanced stance, contests without fouling, forces handlers toward the sideline.' },
    hiPost: { label: 'The High-Post Passer', tier: 'common', desc: 'A hub at the free-throw line: catches facing the rim, finds cutters, takes the open elbow jumper.' },
    transition: { label: 'The Transition Runner', tier: 'common', desc: 'Fills the lanes on every rebound or steal, head up. Easy two-on-one layups, or a smooth pull-up if the paint is crowded.' },
    offBall: { label: 'The Off-Ball Mover', tier: 'common', desc: 'Never stands still: V-cuts, baseline screens and flares to find pockets of space for easy catch-and-shoot twos.' },
  };
  GK.isPS = (p, id) => !!(p && p.d && p.d.playstyle === id);
  // PHYSICAL shows: from ~72 you start to look bulkier, 80s clearly, 90+ a lot
  // how built someone looks: strength packed on a short frame looks huge; the same strength stretched over 2 m looks
  // athletic; little strength on a tall frame looks skinny (−1 … 3)
  GK.bulkOf = (str, h) => GK.clamp(Math.round((str - 62) / 11 - ((h || 185) - 185) / 15), -1, 3);
  // ---------------------------------------------------------------- the radar (5 stats, 0–100)
  // shoot (shots & pass accuracy), speed (feet, rush, vertical), defence (steal / defend / block windows, steal cooldown),
  // handle (dribble windows & distance, agility, pass speed, catching), physical (strength: screens, contact, boards, bulk)
  GK.RADAR = [['shoot', 'SHOOT'], ['speed', 'SPEED'], ['defence', 'DEFENCE'], ['handle', 'HANDLE'], ['physical', 'PHYSICAL']];
  GK.radarOf = (r) => ({ shoot: Math.round((r.three + r.mid + r.finish + r.pass) / 4), speed: Math.round((r.speed + r.accel + r.jump) / 3), defence: Math.round((r.perD + r.steal + r.block + r.intD) / 4), handle: Math.round((r.handle * 2 + r.pass) / 3), physical: Math.round(r.strength * 0.7 + r.rebound * 0.3) });
  GK.fixRadar = (rad) => { const o = Object.assign({ shoot: 72, speed: 72, defence: 74, handle: 72, physical: 66 }, rad || {}); GK.RADAR.forEach(([k]) => (o[k] = GK.clamp(Math.round(o[k]), 10, 100))); return o; };
  GK.applyRadar = (r, rad0) => { const rad = GK.fixRadar(rad0); return Object.assign(r, { three: rad.shoot, mid: rad.shoot, ft: rad.shoot, finish: Math.round(rad.shoot * 0.6 + rad.speed * 0.4), pass: Math.round((rad.shoot + rad.handle) / 2), speed: rad.speed, accel: rad.speed, jump: rad.speed, perD: rad.defence, steal: rad.defence, block: Math.round(rad.defence * 0.8 + rad.physical * 0.2 - 6), intD: Math.round(rad.defence * 0.6 + rad.physical * 0.4), handle: rad.handle, strength: rad.physical, rebound: Math.round(rad.physical * 0.6 + rad.speed * 0.2 + rad.defence * 0.2) }); };
  // ---------------------------------------------------------------- kits: every team has a light and a dark one
  const lum = (h) => { const n = parseInt(String(h || '#888888').slice(1, 7), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const hexD = (a, b) => { const x = parseInt(a.slice(1, 7), 16), y = parseInt(b.slice(1, 7), 16); return Math.hypot(((x >> 16) & 255) - ((y >> 16) & 255), ((x >> 8) & 255) - ((y >> 8) & 255), (x & 255) - (y & 255)) / 441; };
  GK.lum = lum;
  // the other kit: a light team gets a dark one in its colour, a dark/colourful team gets white with its colour as trim
  GK.altKit = function (def) {
    if (def.alt) return Object.assign({}, def, def.alt, { altKit: true });
    const light = lum(def.jersey) > 0.6, accent = light ? (lum(def.trim) < 0.6 ? def.trim : GK.shade(def.jersey, 0.35)) : def.jersey;
    const k = light ? { jersey: GK.shade(accent, lum(accent) > 0.35 ? 0.55 : 1), trim: def.jersey, shorts: GK.shade(accent, lum(accent) > 0.35 ? 0.5 : 0.92), num: '#f4f4f4' } : { jersey: '#f2f0ea', trim: accent, shorts: '#ecebe4', num: accent };
    return Object.assign({}, def, k, { altKit: true, paint: def.paint });
  };
  GK.kitFor = function (away, home) {
    const clash = hexD(away.jersey, home.jersey) < 0.28 || Math.abs(lum(away.jersey) - lum(home.jersey)) < 0.18 && hexD(away.jersey, home.jersey) < 0.45;
    return clash ? GK.altKit(away) : away;
  };
  // heights: 1m60 … 2m17, by position
  GK.HEIGHTS = { PG: [160, 186], G: [162, 189], SG: [170, 194], SF: [178, 201], F: [182, 204], PF: [186, 209], C: [193, 217] };

  // Kōyō Gakuen: placeholder "official" teammates with real personalities (to be replaced by the story cast)
  GK.ROSTER_HOME = [
    P('you', 'You', 'あなた', 7, 'SF', { three: 68, mid: 70, finish: 70, dunk: 45, ft: 74, pass: 66, handle: 70, speed: 72, accel: 74, stamina: 74, strength: 62, jump: 70, perD: 66, intD: 58, steal: 66, block: 52, rebound: 60, iq: 68, height: 184 }, 'floorGeneral', { user: true, trust: 1, skin: '#e8b48a', hair: '#1c1a1e', hairStyle: 'spiky', eye: '#d84a3a', band: '#b8232f', triggers: ['defender', 'playmaker'], playstyle: 'offBall' }),
    P('mori', 'Kaito Mori', '森 海斗', 4, 'PG', { three: 66, mid: 64, finish: 60, pass: 82, handle: 80, speed: 76, accel: 78, perD: 64, steal: 70, iq: 82, height: 168, rebound: 40, block: 30 }, 'floorGeneral', { captain: true, trust: 0.55, voice: 'leader', lines: 'captain', skin: '#f0c8a0', hair: '#2a1e18', hairStyle: 'neat', eye: '#5a8ad8', dot: '#ff5a6a', triggers: ['playmaker'], playstyle: 'tempo' }),
    // RED — a test monster on your side, to see what an elite player does with the system
    P('red', 'RED', 'レッド', 0, 'SG', { three: 86, mid: 88, finish: 89, dunk: 86, ft: 86, pass: 86, handle: 97, speed: 96, accel: 97, stamina: 90, strength: 78, jump: 92, perD: 88, intD: 70, steal: 90, block: 66, rebound: 70, iq: 92, height: 192 }, 'scorer', { trust: 0.5, voice: 'loud', lines: 'cold', skin: '#e8b48a', hair: '#d81f2a', hairStyle: 'up', eye: '#ff3030', dot: '#ff2a2a', triggers: ['emperor', 'ace'], sp: 'formless', playstyle: 'wild', brain: { iq: 0.92, composure: 0.9 } }),
    P('ishida', 'Ren Ishida', '石田 蓮', 10, 'SG', { three: 76, mid: 72, finish: 64, pass: 56, handle: 70, speed: 72, perD: 54, steal: 60, iq: 58, height: 179 }, 'hothead', { trust: 0.35, mood: 0, voice: 'loud', lines: 'hothead', skin: '#e4ae84', hair: '#e8c860', hairStyle: 'spiky', eye: '#e8a030', dot: '#4ad8ff', triggers: ['ace'], playstyle: 'slasher' }),
    P('okabe', 'Daichi Okabe', '岡部 大地', 8, 'PF', { three: 40, mid: 58, finish: 68, dunk: 50, pass: 54, handle: 48, speed: 62, strength: 76, jump: 68, perD: 58, intD: 72, rebound: 76, block: 60, height: 194, stamina: 82 }, 'workhorse', { trust: 0.5, voice: 'quiet', lines: 'quiet', skin: '#c88c62', hair: '#151215', hairStyle: 'buzz', eye: '#6ad86a', dot: '#7cff6a', triggers: ['defender'], sp: 'tipout', playstyle: 'energy' }),
    P('tanaka', 'Gōki Tanaka', '田中 剛輝', 15, 'C', { three: 20, mid: 46, finish: 72, dunk: 72, ft: 55, pass: 50, handle: 38, speed: 54, accel: 52, strength: 84, jump: 64, perD: 42, intD: 80, rebound: 82, block: 76, height: 206, stamina: 64 }, 'gentleGiant', { trust: 0.45, voice: 'quiet', lines: 'giant', skin: '#d8a07a', hair: '#3a2a22', hairStyle: 'bowl', eye: '#e8c84a', dot: '#ffb43a', triggers: ['defender'], sp: 'wall', playstyle: 'pnrBig' }),
    P('aoki', 'Shun Aoki', '青木 駿', 6, 'PG', { three: 58, pass: 66, handle: 66, speed: 74, steal: 62, iq: 56, height: 163, rebound: 36 }, 'nervousRookie', { trust: 0.7, voice: 'quiet', lines: 'rookie', skin: '#f4d2b2', hair: '#6a4228', hairStyle: 'short', eye: '#b87ae8', dot: '#c88aff', triggers: [], playstyle: 'transition' }),
    P('endo', 'Takumi Endō', '遠藤 拓海', 12, 'SF', { three: 70, mid: 68, finish: 64, handle: 62, perD: 50, stamina: 56, height: 187, iq: 70 }, 'lazyTalent', { trust: 0.3, voice: 'cold', lines: 'cold', skin: '#ecc29c', hair: '#2a3048', hairStyle: 'long', eye: '#7ac8ff', dot: '#ff8ad8', triggers: ['emperor', 'ace'], playstyle: 'catchShoot' }),
  ];
  // Ryūmon High: made-up opponents ("brainless" bots with simple, realistic patterns)
  const SUR = ['Saitō', 'Kimura', 'Hayashi', 'Shimizu', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Kondō', 'Fujita', 'Nakano', 'Ogawa', 'Murata', 'Takeda', 'Hirano', 'Kudō'];
  // the made-up opponents: a look is just skin + hair + eyes — that's all a new character needs
  const SKINS = ['#f4d2b2', '#f0c8a0', '#e8b48a', '#e0a878', '#d0966a', '#b87a52', '#8a5a3a'];
  const HAIRS = ['#151215', '#1c1a1e', '#2a1e18', '#3a2a22', '#4a3020', '#6a4228', '#8a5a30', '#c89a50', '#e8c860', '#b83a2a', '#2a3048', '#d8d4cc'];
  const EYES = ['#2a1c14', '#3a2a1a', '#4a3a2a', '#5a8ad8', '#6a9a5a', '#8a6a3a', '#d84a3a', '#e8a030', '#9a5ad8'];
  const lookFor = (r) => ({ skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * (r() < 0.7 ? 6 : HAIRS.length))], hairStyle: GK.sprites.HAIR[Math.floor(r() * 8)], eye: EYES[Math.floor(r() * EYES.length)], band: r() < 0.15 ? '#e8b830' : null });
  GK.makeOpponents = function (seed) {
    const r = GK.seeded(seed || Date.now());
    const names = SUR.slice().sort(() => r() - 0.5);
    const base = [
      ['PG', 5, { pass: 74, handle: 74, speed: 74, three: 62, steal: 64, height: 174 }],
      ['SG', 11, { three: 72, mid: 68, speed: 70, height: 180 }],
      ['SF', 9, { mid: 66, finish: 66, perD: 64, height: 185 }],
      ['PF', 13, { finish: 66, strength: 74, rebound: 72, intD: 68, height: 190, three: 42 }],
      ['C', 14, { finish: 68, dunk: 62, strength: 80, rebound: 78, block: 70, intD: 76, height: 198, three: 18, speed: 52, handle: 36 }],
      ['G', 7, { pass: 64, handle: 64, speed: 72, height: 176 }],
      ['F', 16, { strength: 68, rebound: 66, height: 189 }],
    ];
    return base.map(([pos, num, rt], i) => {
      const jitter = {}; Object.keys(rt).forEach((k) => { jitter[k] = k === 'height' ? rt[k] : GK.clamp(Math.round(rt[k] + (r() - 0.5) * 10), 15, 95); });
      const hr = GK.HEIGHTS[pos] || [175, 195]; jitter.height = Math.round(hr[0] + (hr[1] - hr[0]) * (r() * 0.6 + r() * 0.4));
      const look = lookFor(r);
      look.triggers = pos === 'PG' ? (r() < 0.6 ? ['playmaker'] : []) : pos === 'SG' ? ['ace'] : pos === 'C' ? (r() < 0.7 ? ['defender'] : []) : r() < 0.2 ? ['emperor'] : [];
      // how they play: a role-player style for their position — now and then a special one (and the stats to back it)
      const COMMON = { PG: ['tempo', 'hiPost', 'tempo'], SG: ['catchShoot', 'corner', 'offBall'], SF: ['slasher', 'offBall', 'catchShoot'], PF: ['pnrBig', 'energy', 'stay'], C: ['pnrBig', 'energy'], G: ['transition', 'tempo'], F: ['stay', 'energy', 'transition'] };
      const ELITE = { PG: ['general', 'phantom'], SG: ['deep', 'wild'], SF: ['wild', 'copycat', 'lock'], PF: ['wall', 'hustler', 'runner'], C: ['anchor', 'wall'], G: ['lock', 'phantom'], F: ['runner', 'hustler'] };
      const pool = COMMON[pos] || ['offBall'];
      look.playstyle = pool[Math.floor(r() * pool.length)];
      if (r() < 0.14 && i !== 0) {
        look.playstyle = (ELITE[pos] || ['wild'])[Math.floor(r() * (ELITE[pos] || ['wild']).length)];
        const boost = { phantom: ['pass', 'handle', 'iq'], anchor: ['block', 'intD', 'jump'], copycat: [], deep: ['three', 'ft'], wild: ['handle', 'finish', 'mid'], general: ['pass', 'handle', 'steal'], runner: ['speed', 'jump', 'dunk', 'rebound'], wall: ['strength', 'rebound'], lock: ['perD', 'steal', 'speed'], hustler: ['rebound', 'jump', 'stamina'] }[look.playstyle] || [];
        boost.forEach((k) => (jitter[k] = GK.clamp((jitter[k] || 60) + 14, 15, 97)));
        if (look.playstyle === 'copycat') Object.keys(jitter).forEach((k) => { if (k !== 'height') jitter[k] = GK.clamp(Math.round((jitter[k] + 62) / 2), 50, 70); });
      }
      const p = P('ryu' + i, names[i] + ' #' + num, names[i], num, pos, jitter, 'bot', Object.assign({ bot: true, zone: i === 1 ? 0.4 : 0.15 }, look));
      if (GK.SP_OF_PS && GK.PLAYSTYLES[look.playstyle] && GK.PLAYSTYLES[look.playstyle].tier === 'elite' && r() < 0.6) p.sp = GK.SP_OF_PS[look.playstyle];
      p.brain.greed = GK.clamp(0.3 + r() * 0.4, 0, 1); p.brain.aggression = GK.clamp(0.35 + r() * 0.4, 0, 1);
      p.brain.iq = Math.max(p.brain.iq, 0.66); // for now everyone reads the floor decently
      p.zoneAware = r() < 0.55;
      return p;
    }).map((p, i) => i === 0 ? Object.assign(P('blue', 'BLUE', 'ブルー', 0, 'PG', { three: 88, mid: 86, finish: 84, dunk: 66, ft: 90, pass: 97, handle: 96, speed: 95, accel: 96, stamina: 90, strength: 66, jump: 86, perD: 90, intD: 64, steal: 94, block: 54, rebound: 58, iq: 96, height: 178 }, 'coldPro', { bot: true, skin: '#f0c8a0', hair: '#2a6ae8', hairStyle: 'slick', eye: '#4ab8ff', triggers: ['playmaker', 'emperor'], playstyle: 'general', sp: 'ankle', zoneAware: true }), { brain: Object.assign({}, GK.BRAIN_PRESETS.coldPro, { iq: 0.96 }) }) : p);
  };

  // ---------------------------------------------------------------- voices (mid-game shouts, timeout talk)
  // Placeholder lines by "voice type"; the AI layer can later write its own. JP flavour where it fits.
  GK.SHOUTS = {
    ball: ['Ball!', 'Here!', 'Open!', 'パス!', 'I got it!'],
    screen: ['Screen!', 'Pick left!', 'Pick right!'],
    help: ['Help!', 'Help side!', 'He\'s by me!'],
    shot: ['Shot!', 'Hands up!'],
    box: ['Box out!', 'Rebound!'],
    switch: ['Switch!', 'I\'ve got him!'],
    nice: ['Nice!', 'ナイス!', 'Let\'s go!', 'That\'s it!'],
    dontmind: ['ドンマイ!', 'Don\'t mind!', 'Next one!', 'Shake it off.'],
    defense: ['D up!', 'Defense!', 'Stop them here!'],
    time: ['Timeout!', 'Time!'],
  };
  // how each personality answers the player's calls
  GK.REPLIES = {
    captain: { yes: ['Got it.', 'Okay, on it.', 'Right.', 'Let\'s do it.'], no: ['Not now.', 'Trust the play.', 'Wait for it.'] },
    hothead: { yes: ['Fine!', 'Yeah yeah.', 'Tch. Okay.'], no: ['Shut up and play.', 'I got this!', 'Then get open!', 'Do it yourself.'] },
    quiet: { yes: ['…okay.', '*nods*', 'Mm.'], no: ['…', '*ignores you*', 'Not yet.'] },
    giant: { yes: ['Okay!', 'I\'ll try.', 'Leave it to me.'], no: ['S-sorry, I can\'t…', 'They\'re on me.'] },
    rookie: { yes: ['Y-yes!', 'Right away!', 'Okay!!'], no: ['I-I\'m covered!', 'Sorry!'] },
    cold: { yes: ['Whatever.', 'Fine.', '…sure.'], no: ['No.', 'Not my job.', 'Tired.', 'Play your own game.'] },
    bot: { yes: ['Okay.'], no: ['No.'] },
  };
})(window.GK);
