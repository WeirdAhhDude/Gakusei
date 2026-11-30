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
  C.inBounds = (x, y) => x > 0 && x < C.L && y > 0 && y < C.W;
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
  const P = (id, name, jp, num, pos, ratings, preset, extra) => Object.assign({ id, name, jp, num, pos, r: R(ratings), brain: Object.assign({}, GK.BRAIN_PRESETS[preset], extra && extra.brain), preset, trust: 0.5, mood: 0.1, zone: 0.3, voice: 'normal' }, extra || {});

  // Kōyō Gakuen: placeholder "official" teammates with real personalities (to be replaced by the story cast)
  GK.ROSTER_HOME = [
    P('you', 'You', 'あなた', 7, 'SF', { three: 68, mid: 70, finish: 70, dunk: 45, ft: 74, pass: 66, handle: 70, speed: 72, accel: 74, stamina: 74, strength: 62, jump: 70, perD: 66, intD: 58, steal: 66, block: 52, rebound: 60, iq: 68, height: 184 }, 'floorGeneral', { user: true, zone: 1, trust: 1, species: 'dog', fur: '#d9873a', fur2: '#f6ead8', band: '#b8232f' }),
    P('mori', 'Kaito Mori', '森 海斗', 4, 'PG', { three: 66, mid: 64, finish: 60, pass: 82, handle: 80, speed: 76, accel: 78, perD: 64, steal: 70, iq: 82, height: 172, rebound: 40, block: 30 }, 'floorGeneral', { captain: true, trust: 0.55, voice: 'leader', lines: 'captain', species: 'fox', fur: '#c8622a', fur2: '#f8efe2', dot: '#ff5a6a' }),
    P('ishida', 'Ren Ishida', '石田 蓮', 10, 'SG', { three: 76, mid: 72, finish: 64, pass: 56, handle: 70, speed: 72, perD: 54, steal: 60, iq: 58, height: 179 }, 'hothead', { trust: 0.35, mood: 0, voice: 'loud', zone: 0.6, lines: 'hothead', species: 'tiger', fur: '#e08a2a', fur2: '#f8efe0', tuft: '#1e1a18', dot: '#4ad8ff' }),
    P('okabe', 'Daichi Okabe', '岡部 大地', 8, 'PF', { three: 40, mid: 58, finish: 68, dunk: 50, pass: 54, handle: 48, speed: 62, strength: 76, jump: 68, perD: 58, intD: 72, rebound: 76, block: 60, height: 188, stamina: 82 }, 'workhorse', { trust: 0.5, voice: 'quiet', lines: 'quiet', species: 'bear', fur: '#7a5030', fur2: '#c8a07a', dot: '#7cff6a' }),
    P('tanaka', 'Gōki Tanaka', '田中 剛輝', 15, 'C', { three: 20, mid: 46, finish: 72, dunk: 72, ft: 55, pass: 50, handle: 38, speed: 54, accel: 52, strength: 84, jump: 64, perD: 42, intD: 80, rebound: 82, block: 76, height: 196, stamina: 64 }, 'gentleGiant', { trust: 0.45, voice: 'quiet', lines: 'giant', species: 'panda', fur: '#f2efe8', fur2: '#ffffff', dot: '#ffb43a' }),
    P('aoki', 'Shun Aoki', '青木 駿', 6, 'PG', { three: 58, pass: 66, handle: 66, speed: 74, steal: 62, iq: 56, height: 170, rebound: 36 }, 'nervousRookie', { trust: 0.7, voice: 'quiet', lines: 'rookie', species: 'rabbit', fur: '#e8e0d6', fur2: '#fff8f0', dot: '#c88aff' }),
    P('endo', 'Takumi Endō', '遠藤 拓海', 12, 'SF', { three: 70, mid: 68, finish: 64, handle: 62, perD: 50, stamina: 56, height: 185, iq: 70 }, 'lazyTalent', { trust: 0.3, voice: 'cold', lines: 'cold', species: 'cat', fur: '#3a3a44', fur2: '#6a6a74', eye: '#e8c84a', dot: '#ff8ad8' }),
  ];
  // Ryūmon High: made-up opponents ("brainless" bots with simple, realistic patterns)
  const SUR = ['Saitō', 'Kimura', 'Hayashi', 'Shimizu', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Kondō', 'Fujita', 'Nakano', 'Ogawa', 'Murata', 'Takeda', 'Hirano', 'Kudō'];
  // the made-up opponents: one look line each (species + colours) — that's all a new character needs
  const LOOKS = [
    { species: 'wolf', fur: '#7a808a', fur2: '#d8dce0' }, { species: 'wolf', fur: '#4a4a52', fur2: '#a8a8b0' },
    { species: 'lion', fur: '#d8a85a', fur2: '#f4e4c0', mane: '#8a4a1a' }, { species: 'boar', fur: '#6a4a3a', fur2: '#a88a78' },
    { species: 'tanuki', fur: '#8a6a4a', fur2: '#e8dcc8' }, { species: 'dog', fur: '#2a2a30', fur2: '#c89a6a' },
    { species: 'cat', fur: '#e8e4dc', fur2: '#ffffff', eye: '#4a8ad8' }, { species: 'fox', fur: '#b8b0a8', fur2: '#f4f0ec' },
    { species: 'bear', fur: '#3a2a20', fur2: '#8a6a50' }, { species: 'tiger', fur: '#f0ece4', fur2: '#ffffff', tuft: '#2a2a30' },
  ];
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
      const look = LOOKS[Math.floor(r() * LOOKS.length)];
      const p = P('ryu' + i, names[i] + ' #' + num, names[i], num, pos, jitter, 'bot', Object.assign({ bot: true, zone: i === 1 ? 0.4 : 0.15 }, look));
      p.brain.greed = GK.clamp(0.3 + r() * 0.4, 0, 1); p.brain.aggression = GK.clamp(0.35 + r() * 0.4, 0, 1);
      return p;
    });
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
