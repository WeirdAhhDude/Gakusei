// Gakusei — the match: setup (1v1 … 5v5; 1v1–3v3 are half court), the fixed-step loop, collisions &
// contact, substitutions, the Zone, cinematics (slow-mo, punch-in zoom, letterbox, impact flashes), the
// camera and all world rendering (portrait: you attack upward; pixel buffer, reflections, cones, meters).
'use strict';
(function (GK) {
  const C = GK.COURT, V = GK.view, S = GK.sprites;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));

  // ================================================================ match setup
  GK.newMatch = function (opts) {
    const n = GK.clamp(opts.mode || 5, 1, 5), diff = opts.difficulty || 'normal';
    // 1v1, 2v2 and 3v3 are played on one basket (FIBA 3x3 style: 12 s shot clock, clear the ball)
    C.half = n <= 3; C.xMin = C.half ? C.L / 2 : 0;
    // the teams: your side (the user is always on team 0) and theirs — Kōyō, Seirin (white or black), the other schools,
    // a random team, or rosters handed in directly (the story mode's scrimmages, pickup games and practice matches)
    const homeKey = opts.homeTeam || 'home', awayKey = opts.awayTeam || 'away';
    const homeAll = (opts.homeRoster || GK.rosterFor(homeKey, opts.seed)).map((d) => GK.withEdits(JSON.parse(JSON.stringify(d))));
    const you = homeAll.find((d) => d.user) || (() => { const y = JSON.parse(JSON.stringify(GK.ROSTER_HOME.find((d) => d.user))); homeAll.unshift(y); return y; })();
    if (you && (opts.radar || GK.settings.radar)) GK.applyRadar(you.r, opts.radar || GK.settings.radar); // your radar (the story has its own)
    if (you && GK.myLook) { const L = GK.myLook(); ['skin', 'hair', 'hairStyle', 'eye', 'glasses', 'band', 'playstyle', 'fem'].forEach((k) => (you[k] = L[k])); you.fem = L.gender === 'f' || !!L.fem; you.triggers = (L.triggers || []).slice(); you.traits = (L.ptraits || []).slice(); you.sp = L.sp || null; you.r.height = GK.clamp(L.h || you.r.height, 150, 217); you.name = 'You'; if (opts.yourNum) you.num = opts.yourNum; }
    let awayAll = (opts.awayRoster || GK.rosterFor(awayKey, (opts.seed || 1) + 1)).map((d) => GK.withEdits(JSON.parse(JSON.stringify(d))));
    awayAll = awayAll.filter((d) => !d.user && d.id !== 'you'); // (you only ever play for your side)
    awayAll.forEach((d) => { if (homeAll.some((q) => q.id === d.id)) d.id = d.id + '_2'; }); // the same school on both sides (Seirin vs Seirin)
    const homeDef = opts.homeDef || GK.TEAMS[homeKey] || GK.TEAMS.home, awayDef0 = opts.awayDef || (awayKey === 'random' ? GK.randomTeamDef(opts.seed) : GK.TEAMS[awayKey]) || GK.TEAMS.away;
    const awayDef = GK.kitFor(awayDef0, homeDef); // white vs white / black vs black: the visitors change into their other kit
    const dShift = opts.homeRoster || opts.awayRoster ? 0 : diff === 'easy' ? -7 : diff === 'hard' ? 6 : 0;
    awayAll.forEach((d) => { for (const k in d.r) if (k !== 'height') d.r[k] = GK.clamp(d.r[k] + dShift, 10, 97); d.brain.iq = GK.clamp(d.brain.iq + dShift / 60, 0.1, 0.95); });
    // starting lineups by position (similar positions if the exact one is missing; the injured sit unless there's no one else)
    const GROUP = { PG: ['PG', 'G', 'SG'], SG: ['SG', 'G', 'PG', 'SF'], SF: ['SF', 'F', 'SG', 'PF'], PF: ['PF', 'F', 'C', 'SF'], C: ['C', 'PF', 'F'] };
    const pickN = (all, wanted, ids) => {
      const on = []; const ok = (d) => !on.includes(d) && !d.user && !d.manager;
      if (ids) ids.forEach((id) => { const d = all.find((q) => q.id === id || q.id === id + '_2'); if (d && !on.includes(d)) on.push(d); });
      const ovr = (d) => Object.values(GK.radarOf(d.r)).reduce((a, v) => a + v, 0);
      const best = (f) => all.filter(f).sort((a, c) => ovr(c) - ovr(a))[0];
      wanted.forEach((pos) => { if (on.filter((d) => !d.user).length >= wanted.length) return; for (const g of GROUP[pos] || [pos]) { const d = best((q) => ok(q) && !q.injured && q.pos === g); if (d) { on.push(d); return; } } const d = best((q) => ok(q) && !q.injured) || all.find(ok); if (d) on.push(d); });
      return on;
    };
    const homeOrder = { 1: [], 2: ['PG'], 3: ['PG', 'C'], 4: ['PG', 'SG', 'C'], 5: ['PG', 'SG', 'PF', 'C'] }[n];
    const awayOrder = { 1: ['SF'], 2: ['PG', 'SF'], 3: ['PG', 'SF', 'C'], 4: ['PG', 'SG', 'SF', 'C'], 5: ['PG', 'SG', 'SF', 'PF', 'C'] }[n];
    const homeStart = [you].concat(pickN(homeAll, homeOrder, opts.homeStart).filter((d) => !d.user)).slice(0, n);
    const awayStart = pickN(awayAll, awayOrder, opts.awayStart).slice(0, n);

    const m = {
      settings: opts, teamSize: n, half: C.half, period: 1, clock: (opts.minutes || 2) * 60, shotFull: C.half ? 12 : 24, shotClock: C.half ? 12 : 24, time: 0, poss: -1,
      phase: 'dead', deadT: 1.2, next: C.half ? { type: 'check', team: null } : { type: 'tip' }, log: [], events: [], fx: [], floats: [], netT: [0, 0], shake: 0, slow: 1, slowSeq: [], zoom: 1, flash: 0, camFlashT: 0,
      cam: { u: C.W / 2, v: C.L / 2 }, autoplay: !!opts.autoplay, userIdleT: 0, userBenchT: 0, contactCd: new Map(), cleared: true, memo: [], kickZ: 0, wind: [], possId: 0,
    };
    const mkTeam = (i, def, attack, all, start) => {
      const t = { i, def, attack, score: 0, fouls: 0, timeouts: 2, run: 0 };
      t.roster = all.map((d) => new GK.Player(d, t));
      t.onCourt = t.roster.filter((p) => start.includes(p.d));
      t.bench = t.roster.filter((p) => !start.includes(p.d));
      return t;
    };
    // you always attack the hoop at the top of the screen; in half court both teams attack it
    m.teams = [mkTeam(0, homeDef, 1, homeAll.filter((d) => !d.manager), homeStart), mkTeam(1, awayDef, C.half ? 1 : 0, awayAll.filter((d) => !d.manager), awayStart)];
    if (!m.next.team) m.next.team = m.teams[Math.random() < 0.5 ? 0 : 1];
    m.players = m.teams[0].onCourt.concat(m.teams[1].onCourt);
    m.user = m.teams[0].onCourt.find((p) => p.user);
    m.ball = new GK.Ball(); m.ref = new GK.Ref(m);
    m.substitute = (out, inn, why) => substitute(m, out, inn, why);
    m.benchUser = (why) => (GK.sideline ? GK.sideline.requestOut(m, why) : benchUser(m, why));
    m.unbenchUser = () => (GK.sideline ? GK.sideline.requestIn(m) : unbenchUser(m));
    if (GK.sideline) { GK.sideline.benchNow = (mm, why) => benchUser(mm, why); GK.sideline.unbenchNow = (mm) => unbenchUser(mm); }
    GK.match = m;
    GK.sideline && GK.sideline.init(m);
    GK.mlife && GK.mlife.init(m);
    GK.render.flip = m.teams[0].attack === 1;
    if (C.half) GK.ai.placeForCheck(m, m.next.team); else GK.ai.placeForTip(m);
    gymImg = GK.gym.build(homeDef, awayDef, opts.court === 'away' ? 'host' : opts.court, opts.court === 'away' ? awayDef : homeDef);
    GK.emit('match', m);
    return m;
  };

  function substitute(m, out, inn, why) {
    const t = out.team; if (!t.onCourt.includes(out) || !t.bench.includes(inn)) return false;
    if (!(m.side && m.time > 0.5)) { inn.x = out.x; inn.y = out.y; } // in the game, the sub runs on from the bench and the other walks off
    inn.vx = inn.vy = 0; inn.state = 'free'; inn.z = 0; inn.man = out.man; inn.spotIdx = out.spotIdx; inn.ai = { t: 0 }; inn.post = null; out.vx = out.vy = 0;
    if (m.ball.holder === out) m.ball.give(inn, 'inbound-hold');
    t.onCourt[t.onCourt.indexOf(out)] = inn; t.bench[t.bench.indexOf(inn)] = out;
    m.players = m.teams[0].onCourt.concat(m.teams[1].onCourt);
    m.players.forEach((p) => { if (p.man === out) p.man = inn; });
    if (m.inbounder === out) m.inbounder = inn;
    if (GK.input && GK.input.target === out) GK.input.target = null;
    GK.ai.assign(m);
    const msg = `🔄 ${inn.user ? 'You' : inn.name} in for ${out.user ? 'you' : out.name}${why ? ' (' + why + ')' : ''}`;
    m.ref.log(msg.replace('🔄 ', 'Sub: '));
    if (t.i === 0) GK.emit('toast', msg);
    return true;
  }
  function benchUser(m, why) {
    const u = m.user, t = u.team;
    const sub = t.bench.filter((b) => !b.fouledOut && !b.cramp && !(b.injT > 0)).sort((a, b) => b.stamina - a.stamina)[0];
    if (!sub) return;
    substitute(m, u, sub, why === 'lazy' ? 'coach\'s decision' : why === 'hurt' ? 'ankle' : why === 'rest' ? 'a breather' : why === 'fainted' ? 'fainted' : 'exhausted');
    u.benched = true; m.userBenchT = why === 'lazy' ? 30 : why === 'rest' ? 25 : 20; m.userBenchedFor = why; m.userIdleT = 0;
    m.events.push({ kind: 'benched', why, t: m.clock });
    if (why !== 'rest') GK.emit('coach', why === 'lazy' ? 'You\'re walking out there. Sit down and watch for a bit.' : why === 'hurt' ? 'Get some ice on that. Sit.' : 'You\'re running on empty. Catch your breath.');
  }
  function unbenchUser(m) {
    const u = m.user, t = u.team; if (!u.benched) return;
    const out = t.onCourt.slice().sort((a, b) => a.stamina - b.stamina)[0];
    u.benched = false; u.cramp = false;
    substitute(m, out, u, null);
    GK.emit('coach', 'Get back in there. Show me something.');
  }

  // ================================================================ cinematics
  // hitstop → slow motion, a punch-in zoom on the action, letterbox bars, an impact flash, crowd camera flashes
  GK.ZONE_COL = '#ff2a2a'; // fallback
  // the Zone's colour is the character's own eye colour (pushed bright so dark eyes still glow)
  GK.zoneCol = (p) => { const e = (p && p.look && p.look.eye) || GK.ZONE_COL; const n = parseInt(e.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b, 1); const k = mx < 140 ? 200 / mx : 1; return GK.shade(e, k); };
  const CINE = {
    sp: { hit: 0.08, slow: 0.22, slowT: 0.8, zoom: 1.42, flash: 0.55, shake: 6, letter: true, cams: 1.4 },
    dunk: { hit: 0.06, slow: 0.35, slowT: 0.75, zoom: 1.4, flash: 0.75, shake: 7, letter: true, cams: 1.6 },
    block: { hit: 0.09, slow: 0.4, slowT: 0.55, zoom: 1.32, flash: 0.6, shake: 9, letter: true, cams: 1.2 },
    ankles: { hit: 0.05, slow: 0.35, slowT: 0.7, zoom: 1.35, flash: 0.3, shake: 6, letter: true, cams: 1 },
    airsteal: { hit: 0.14, slow: 0.3, slowT: 0.65, zoom: 1.45, flash: 0.7, shake: 11, letter: true, cams: 1.4 },
    duel: { hit: 0.08, slow: 0.5, slowT: 0.4, zoom: 1.25, flash: 0.5, shake: 8, letter: true, cams: 0.6 },
    buzzer: { hit: 0, slow: 0.3, slowT: 1.2, zoom: 1.3, flash: 0.5, shake: 5, letter: true, cams: 2.5 },
    clutch: { hit: 0, slow: 0.45, slowT: 0.6, zoom: 1.22, flash: 0.25, shake: 3, letter: true, cams: 1.5 },
    zone: { hit: 0.05, slow: 0.3, slowT: 0.95, zoom: 1.28, flash: 0.45, shake: 2, letter: true, cams: 0.6, tint: '#7ad0ff' },
    perfect: { hit: 0, slow: 0.7, slowT: 0.35, zoom: 1.1, flash: 0, shake: 0, letter: false, cams: 0.6 },
    steal: { hit: 0.04, slow: 0.6, slowT: 0.3, zoom: 1.12, flash: 0.2, shake: 3, letter: false, cams: 0.4 },
    and1: { hit: 0.05, slow: 0.5, slowT: 0.5, zoom: 1.2, flash: 0.35, shake: 4, letter: true, cams: 1 },
  };
  GK.cine = function (kind, at) {
    const m = GK.match, c = CINE[kind]; if (!m || !c || GK.simulating) return;
    if (m.cine && m.cine.t < m.cine.dur * 0.5 && (CINE[m.cine.kind].zoom || 1) > c.zoom) return; // don't stomp a bigger moment
    m.slowSeq = [];
    if (c.hit) m.slowSeq.push([0.04, c.hit]);
    if (c.slow < 1) m.slowSeq.push([c.slow, c.slowT]);
    m.cine = { kind, t: 0, dur: (c.hit || 0) + c.slowT + 0.35, zoom: c.zoom, at: at || m.ball, letter: c.letter, tint: c.tint };
    if (c.flash) m.flash = Math.max(m.flash, c.flash);
    if (c.shake) m.shake = Math.max(m.shake, c.shake);
    if (c.cams) m.camFlashT = Math.max(m.camFlashT, c.cams);
  };

  // ================================================================ events → effects
  // ---------------------------------------------------------------- the Zone
  // max adrenaline (it stays maxed once reached) + your style's trigger:
  //   Ace: over 60% of the team's points · Defender: 3 blocks/steals in a row without fouling ·
  //   Playmaker: 3 assists in a row without a turnover · Emperor: drop 2 different defenders with dribble moves in one
  //   possession, then score or assist right away
  const trig = (p, st) => {
    const T = p.trig;
    if (st === 'ace') { const mine = p.st.pts - (T.ptsAt || 0), team = p.team.score - (T.teamAt || 0); return mine >= 6 && mine / Math.max(1, team) > 0.6; } // since max adrenaline
    if (st === 'defender') return T.defender >= 3;
    if (st === 'playmaker') return T.playmaker >= 3;
    if (st === 'emperor') return !!T.emperorDone;
    return false;
  };
  GK.zoneTrig = trig;
  GK.zoneCheck = function (p) {
    const m = GK.match; if (!m || !p || p.zoneT > 0 || p.adren < 100 || p.b2 < 30 || p.benched) return;
    const st = (p.d.triggers || []).find((k) => trig(p, k));
    if (st) { p.zoneStyle = st; GK.emit('zone', p); }
  };
  // every success / failure goes through here: zone triggers, and the second breath (wins lift it, losses cost it)
  GK.zoneEvent = function (p, kind, other) {
    const m = GK.match; if (!m || !p || !p.trig) return;
    const T = p.trig;
    if (!p.adrenLock) { // before max adrenaline the trigger doesn't count — only the breath swings do
      if (kind === 'steal' || kind === 'block' || kind === 'assist' || kind === 'score') p.breath2(1.5); else if (kind === 'tov') p.breath2(-3); else if (kind === 'miss') p.breath2(-1.5);
      return;
    }
    const emperorFinish = () => { const e = T.emperor; if (e && e.poss === m.possId && e.drops.size >= 2 && m.time - e.t < 6) T.emperorDone = true; };
    switch (kind) {
      case 'steal': case 'block': T.defender++; p.breath2(1.5); break;
      case 'foul': T.defender = 0; break;
      case 'assist': T.playmaker++; p.breath2(1.5); emperorFinish(); break;
      case 'tov': T.playmaker = 0; T.emperor = null; p.breath2(-3); break;
      case 'miss': p.breath2(-1.5); break;
      case 'score': p.breath2(1.5); emperorFinish(); break;
      case 'drop': if (!T.emperor || T.emperor.poss !== m.possId) T.emperor = { poss: m.possId, drops: new Set(), t: m.time }; T.emperor.drops.add(other && other.id); T.emperor.t = m.time; p.breath2(1); break;
    }
    GK.zoneCheck(p);
  };
  // a compact code for every notable thing that happens between two people — what a future AI layer reads to remember
  // ("ANK you yamada" = you broke Yamada's ankles). Saved with the game in the career log.
  GK.memo = function (code, a, b) { const m = GK.match; if (!m || !m.memo) return; m.memo.push({ c: code, a: a && a.id, b: b && b.id, t: Math.round(m.clock), s: m.teams[0].score + '-' + m.teams[1].score }); };
  // test hook: drop yourself into the Zone
  GK.zoneForce = function (p) { p = p || (GK.match && GK.match.user); if (!p || p.zoneT > 0) return; p.adren = 100; p.adrenLock = true; if (p.b2 < 30) p.b2 = 60; p.zoneStyle = (p.d.triggers || [])[0] || 'ace'; GK.emit('zone', p); };
  GK.on('zone', (p) => {
    const m = GK.match; if (!m || p.zoneT > 0) return;
    p.zoneT = 1; p.adren = 100; p.adrenLock = true;
    p.b2 = Math.min(150, p.b2 + 50); // the Zone hands you +50% of your second breath
    p.trig.defender = 0; p.trig.playmaker = 0; p.trig.emperorDone = false; p.trig.emperor = null;
    GK.cine('zone', p); GK.memo('ZON', p);
    const st = GK.TRIGGERS[p.zoneStyle] ? GK.TRIGGERS[p.zoneStyle].label : '';
    GK.emit('banner', { text: p.user ? 'ZONE' : `${p.name.replace(/ #\d+$/, '')} — ZONE`, sub: 'ゾーン' + (st ? ' · ' + st : ''), kind: 'zone' });
    GK.emit('sfx', 'zone');
    m.ref.log(`${p.user ? 'You enter' : p.name + ' enters'} the Zone${st ? ' (' + st + ')' : ''}`);
    // two teammates in the Zone at once: a moment of its own
    const mate = m.players.find((o) => o !== p && o.team === p.team && o.zoneT > 0 && !o.benched);
    if (mate) { GK.duoZone(m, p, mate); return; }
    // everyone on the floor knows
    m.players.filter((o) => !o.user && o !== p && Math.random() < 0.5).slice(0, 2).forEach((o) => o.say(o.team === p.team ? GK.pick(['Feed him!', 'He\'s locked in!', 'Give it to him!']) : GK.pick(['He\'s in the Zone!', 'Double him!', 'Watch out—']), 1.4));
  });
  // DOUBLE ZONE: both of you locked in — every pass between you is untouchable and on time, and the one who wasn't
  // expecting company reacts in character (the AI writes it when it's on)
  const DUO = {
    captain: ['Now we\'re talking. Run it with me.', 'Both of us? …Let\'s end this.'],
    hothead: ['Hah?! Don\'t steal my moment— fine, keep up!', 'Two of us in here? They\'re finished.'],
    quiet: ['…I see it too.', '*a single nod*'],
    giant: ['W-whoa… I can feel it too!', 'Is this… what you see?'],
    rookie: ['Both of you are glowing—!', 'I-I\'ll just… stay out of your way!'],
    cold: ['…Heh. Took you long enough. Try to keep up.', 'Don\'t slow me down now.', '…So you can get here too. Interesting.'],
    bot: ['…'],
  };
  GK.duoZone = function (m, a, b) {
    if (m.duo && m.duo.a.zoneT > 0 && m.duo.b.zoneT > 0) return;
    m.duo = { a, b, t0: m.time };
    [a, b].forEach((p) => { p.breath2(8); p.addAdren(0); });
    GK.cine('zone', a); GK.memo('DUO', a, b);
    GK.emit('banner', { text: 'DOUBLE ZONE', sub: `${nm(a)} × ${nm(b)} — in sync`, kind: 'zone' });
    m.ref.log(`${nm(a)} and ${nm(b)} are both in the Zone — perfect sync`);
    const npc = !b.user ? b : !a.user ? a : null, other = npc === a ? b : a;
    if (npc) {
      npc.say(GK.pick(DUO[npc.d.lines] || DUO.bot), 2.6);
      if (GK.llm && GK.llm.on && GK.llm.on('aiTalk') && !GK.simulating) {
        GK.llm.json(`${GK.llm.world}\nYou write ONE short in-game shout (max 14 words) for a basketball character, in character, at the moment both he and a teammate enter "the Zone" at the same time. Personality: ${npc.d.lines}, ${npc.d.preset}${npc.d.persona ? ', ' + npc.d.persona : ''}. He ${npc.d.zoneAware ? 'knows' : 'barely understands'} what the Zone is. Reply JSON {"line":""}.`, `${nm(npc)} sees ${nm(other)} enter the Zone right alongside him. Score ${m.teams[0].score}-${m.teams[1].score}.`, { maxTokens: 80 })
          .then((r) => { if (r && r.line && GK.match === m) npc.say(String(r.line).slice(0, 90), 3); }).catch(() => {});
      }
    }
  };
  GK.on('faint', (p) => {
    const m = GK.match; if (!m || GK.simulating) return;
    m.ref.log(`${p.user ? 'You' : p.name} collapsed — out of breath`); m.events.push({ kind: 'faint', who: p, t: m.clock });
    GK.emit('banner', { text: p.user ? 'YOU FAINTED' : 'COLLAPSED', sub: p.user ? 'Your second breath hit zero' : p.name.replace(/ #\d+$/, '') + ' ran out of air', kind: 'ref' });
    if (p.user && m.teamSize >= 4) setTimeout(() => { if (GK.match === m && !p.benched) m.benchUser('fainted'); }, 2500);
  });
  GK.on('gasp', (p) => { if (!p.bubble && Math.random() < 0.6) p.say(p.user ? '*gasping*' : GK.pick(['*gasp*', 'Haa… haa…', '*hands on knees*']), 1.4); });
  GK.on('zoneEnd', (p) => { const m = GK.match; if (!m) return; p.adrenLock = false; p.adren = 30; /* out of the Zone: adrenaline drops back to 30% */ m.ref.log(`${p.user ? 'You fall' : p.name + ' falls'} out of the Zone`); if (p.user) GK.emit('toast', 'You fall out of the Zone — second breath spent'); });
  GK.on('kick', (k) => { const m = GK.match; if (!m) return; m.kickZ = Math.max(m.kickZ, k); m.shake = Math.max(m.shake, k * 1.6); });
  GK.on('cramp', (p) => { const m = GK.match; if (!m) return; p.say(p.user ? 'Ngh— my leg…' : GK.pick(['Ah— cramp…', 'My calf…!', 'I think I got a cramp…']), 2); m.events.push({ kind: 'cramp', who: p, t: m.clock }); if (p.user) GK.emit('banner', { text: 'CRAMP', sub: 'You pushed too hard — rest at a timeout', kind: 'ref' }); });
  GK.on('net', (side) => { if (GK.match) GK.match.netT[side] = 1; });
  GK.on('shake', (n) => { if (GK.match) GK.match.shake = Math.max(GK.match.shake, n); });
  GK.on('fx', (e) => { const m = GK.match; if (!m) return; for (let i = 0; i < (e.n || 4); i++) m.fx.push({ kind: e.kind, x: e.x + GK.rand(-0.2, 0.2), y: e.y + GK.rand(-0.1, 0.1), z: e.z != null ? e.z : 0.05, vx: GK.rand(-0.8, 0.8) * (e.spd || 1), vy: GK.rand(-0.8, 0.8) * (e.spd || 1), vz: GK.rand(0.2, 0.8) * (e.spd || 1), t: 0, life: GK.rand(0.3, 0.6) }); });
  GK.on('score', ({ s, f }) => {
    const m = GK.match;
    s.team.onCourt.forEach((p) => { if (p !== s && !p.user && Math.random() < 0.3) p.say(GK.pick(GK.SHOUTS.nice), 1.1); });
    if (s.user || m.teams[0] === s.team) m.floats.push({ text: '+' + (s.team.score - (s.team._last || 0)), x: s.x, y: s.y, t: 0, col: '#ffd84a' });
    s.team._last = s.team.score;
    const diff = Math.abs(m.teams[0].score - m.teams[1].score);
    if (f && f.shotKind === 'dunk') GK.cine('dunk', s);
    else if (m.clock <= 0.05) GK.cine('buzzer', s);
    else if (m.clock < 6 && diff <= 2) GK.cine('clutch', s);
  });
  GK.on('release', ({ p, label, q }) => {
    const m = GK.match; if (!m) return;
    const col = label === 'PERFECT' ? '#7cff8a' : /SLIGHTLY/.test(label) ? '#ffe27a' : '#ff8a6a';
    m.floats.push({ text: label === 'PERFECT' ? 'PERFECT!' : label, x: p.x, y: p.y, t: 0, col, small: true, z: 2.6 });
    if (label === 'PERFECT') { GK.cine('perfect', p); p.greenT = 0.6; }
  });

  // ================================================================ the loop
  let last = 0, acc = 0, gymImg = null;
  const STEP = 1 / 60;
  GK.loop = function (now) {
    requestAnimationFrame(GK.loop);
    const m = GK.match;
    const dtReal = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (GK.mode === 'story' && GK.story && GK.story.on) { GK.story.frame(dtReal); return; }
    if (GK.mode === 'school' && GK.school && GK.school.on) { GK.school.frame(dtReal); return; }
    if (!m) return;
    // the crowd under the game (none on the title screen; a full house at the arena, a few people in a school gym, the
    // city around a street court)
    if (GK.audio && GK.audio.ambience) {
      const ct = m.settings && m.settings.court, story = GK.mode === 'story-match', training = story && GK.story && GK.story.S && (GK.story.S.pendingMatch || {}).kind === 'training';
      if (GK.mode === 'title' || m.autoplay && GK.mode !== 'match') GK.audio.ambience(null);
      else if (ct === 'street') GK.audio.ambience('city', 1);
      else GK.audio.ambience('crowd', training ? 0.25 : ct === 'arena' || !ct ? 1.3 : 0.65);
      if (!GK.paused) GK.audio.ambTick(dtReal);
    }
    if (!GK.paused && !GK.freeze) {
      // slow motion sequence (hitstop, then slow-mo)
      if (m.slowSeq.length) { m.slow = m.slowSeq[0][0]; m.slowSeq[0][1] -= dtReal; if (m.slowSeq[0][1] <= 0) m.slowSeq.shift(); }
      else m.slow = 1;
      if (m.cine) { m.cine.t += dtReal; if (m.cine.t > m.cine.dur) m.cine = null; }
      acc += dtReal * m.slow;
      let steps = 0;
      while (acc >= STEP && steps < 5) { step(m, STEP); acc -= STEP; steps++; }
      if (steps === 5) acc = 0;
      m.flash = Math.max(0, m.flash - dtReal * 5); m.camFlashT = Math.max(0, m.camFlashT - dtReal);
    }
    render(m, dtReal);
    GK.hud && GK.hud.frame(m, dtReal);
    GK.music && GK.music.update(m, dtReal);
  };
  // test hook: run the simulation as fast as possible (no rendering)
  GK.simulate = function (secs) {
    const m = GK.match; GK.simulating = true;
    for (let t = 0; t < secs; t += STEP) { if (m.phase === 'timeout') { if (document.querySelector('#modal.on')) GK.hud.close(); m.ref.resumeFromTimeout(); } step(m, STEP); if (m.phase === 'over') break; }
    GK.simulating = false; m.slowSeq = []; m.cine = null;
  };
  function step(m, dt) {
    if (m.phase === 'over') { GK.sideline && GK.sideline.postTick(m, dt); updateFx(m, dt); return; }
    if (m.phase === 'timeout') { updateFx(m, dt); return; }
    if (m.spFreeze > 0 && !GK.simulating) { m.spFreeze -= dt; return; } // an SP cut-in: everything holds still
    GK.input && GK.input.apply(m, dt);
    GK.ai.update(m, dt);
    GK.mlife && GK.mlife.tick(m, dt);
    GK.sideline && GK.sideline.tick(m, dt);
    m.possT = (m.possT || 0) + dt;
    const zoneOn = m.user && m.user.zoneT > 0;
    for (const p of m.players) p.update(zoneOn && !(p.zoneT > 0) ? dt * 0.85 : dt);
    // the Copycat: every second he copies a bit more of the strongest player on the other team (up to 70% of the gap)
    m.copyT = (m.copyT || 0) - dt;
    if (m.copyT <= 0) { m.copyT = 1; for (const p of m.players) if (GK.isPS(p, 'copycat')) copycat(m, p); }
    if (GK.qte && !m.autoplay && !GK.simulating) GK.qte.check(m, dt);
    for (const t of m.teams) for (const b of t.bench) { b.b1 = Math.min(100, b.b1 + dt * 16); b.b2 = Math.min(100, b.b2 + dt * 2.2); /* the bench brings the second breath back */ b.lowT = 0; b.gasp = false; if (b.injT > 0) b.injT = Math.max(0, b.injT - dt * 2); if (b.cramp && b.stamina > 90 && !b.user) b.cramp = Math.random() < 0.999; }
    GK.codes && GK.codes.tick(m, dt);
    collide(m, dt);
    m.ball.update(dt);
    m.ref.update(dt);
    // the coach watches effort: standing around on defense / not moving while the play is on
    const u = m.user;
    if (u && !u.benched && m.phase === 'live') {
      const idle = u.speed < 0.6 && !u.hasBall && !u.in.stance && u.state === 'free';
      m.userIdleT = idle ? m.userIdleT + dt : Math.max(0, m.userIdleT - dt * 2);
    }
    if (u && u.benched && m.phase === 'live') m.userBenchT -= dt;
    if (u && !u.benched) u.st.secOn = (u.st.secOn || 0) + dt;
    for (const p of m.players) if (p.celebrateT > 0) p.celebrateT -= dt;
    updateFx(m, dt);
    updateCamera(m, dt);
  }

  function copycat(m, p) {
    const foes = m.teams[1 - p.team.i].onCourt.filter((o) => !o.benched); if (!foes.length) return;
    const best = foes.slice().sort((a, b) => Object.values(b.radar).reduce((x, y) => x + y, 0) - Object.values(a.radar).reduce((x, y) => x + y, 0))[0];
    const total = (m.settings.minutes || 2) * 60, prog = GK.clamp((total - m.clock) / (total * 0.75), 0, 1);
    p._base = p._base || Object.assign({}, p.r);
    for (const k in p.r) { if (k === 'height') continue; const gap = Math.max(0, best.r[k] - p._base[k]); p.r[k] = Math.round(p._base[k] + gap * 0.7 * prog); }
    p.radar = GK.radarOf(p.r);
    if (prog > 0.3 && !p._copied) { p._copied = true; m.ref.log(`${p.name} is copying ${best.user ? 'you' : best.name}`); if (!p.bubble) p.say(GK.pick(['…I see.', 'Got it.', 'Like this?']), 1.4); }
  }
  // ================================================================ collisions & contact
  // Bodies bump (you see it: both avatars jolt), a ball handler who runs into a defender standing in front
  // of him gets slowed down — unless he RUSHes through (then the defender gets rocked). Hard hits stagger,
  // sometimes someone goes down. The referee only blows the whistle for the clear stuff.
  function collide(m, dt) {
    const P = m.players;
    for (const [k, v] of m.contactCd) { if (v <= m.time) m.contactCd.delete(k); }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j];
      if (a.benched || b.benched) continue;
      const ra = a.in.stance ? 0.4 : a.state === 'down' ? 0.45 : 0.31, rb = b.in.stance ? 0.4 : b.state === 'down' ? 0.45 : 0.31;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = ra + rb;
      if (d >= min + 0.12 || d === 0) continue;
      if (Math.abs(a.z - b.z) > 0.9) continue; // one is way up in the air
      const nx = dx / d, ny = dy / d;
      // the handler and the wall in front of him
      if (a.team !== b.team && m.phase === 'live') {
        const h = a.hasBall ? a : b.hasBall ? b : null, df = h === a ? b : h === b ? a : null;
        if (h && df && df.state !== 'down') {
          const into = (h.vx * (df.x - h.x) + h.vy * (df.y - h.y)) / (Math.hypot(df.x - h.x, df.y - h.y) || 1);
          if (into > 0.7) {
            // PHYSICAL: a strong driver rocks (even floors) the defender; a strong defender walls the driver up harder
            const diffS = h.str - df.str;
            if (h.rushT > 0 && h.state === 'free') { if (!df.staggerT) df.stagger(0.35, GK.clamp(0.05 + diffS * 0.22, 0.01, 0.6)); if (diffS > 0.4) df.offT = Math.max(df.offT, 0.25 * diffS); }
            else { h.blockT = Math.max(h.blockT || 0, 0.22); h.blockK = GK.clamp(0.5 + diffS * 0.3, 0.2, 0.85); }
          }
        }
      }
      if (d >= min) continue;
      const vrel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; // >0: approaching
      // heavier / set players move less
      // SP: the Brick Wall doesn't move (and knocks the runner back); a Meteor Jam goes through you
      const wallA = GK.sp && (GK.sp.has(a, 'wall') || a.meteorT > 0), wallB = GK.sp && (GK.sp.has(b, 'wall') || b.meteorT > 0);
      if (a.team !== b.team && m.phase === 'live' && (wallA || wallB) && !(wallA && wallB)) { const w = wallA ? a : b, o = wallA ? b : a; if (o.state !== 'down' && !(o.bumpedSP > m.time)) { o.bumpedSP = m.time + 1; o.knockDown(w.meteorT > 0 ? 1 : 0.9); const k = wallA ? 1 : -1; o.vx = nx * k * 4; o.vy = ny * k * 4; GK.emit('shake', 5); GK.emit('sfx', 'bump'); GK.emit('fx', { kind: 'dust', x: o.x, y: o.y, n: 6 }); } }
      const wa = (a.r.strength + a.r.height * 0.3) * (a.setT > 0.25 ? 3 : 1) * (a.state === 'down' ? 4 : 1) * (wallA ? 40 : 1);
      const wb = (b.r.strength + b.r.height * 0.3) * (b.setT > 0.25 ? 3 : 1) * (b.state === 'down' ? 4 : 1) * (wallB ? 40 : 1);
      const over = min - d, sa = wb / (wa + wb), sb = wa / (wa + wb);
      a.x -= nx * over * sa; a.y -= ny * over * sa; b.x += nx * over * sb; b.y += ny * over * sb;
      if (vrel > 0) { a.vx -= nx * vrel * sa; a.vy -= ny * vrel * sa; b.vx += nx * vrel * sb; b.vy += ny * vrel * sb; }
      // you can see contact
      if (vrel > 1.2) {
        const k = Math.min(0.28, 0.08 + vrel * 0.035); a.bumpT = Math.max(a.bumpT || 0, k); b.bumpT = Math.max(b.bumpT || 0, k);
        a.bumpDir = Math.atan2(-ny, -nx); b.bumpDir = Math.atan2(ny, nx);
        if (vrel > 2.4) { GK.emit('fx', { kind: 'dust', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, n: 3 }); GK.emit('sfx', 'bump'); }
      }
      if (vrel > 5 && m.phase === 'live') { a.stagger(0.3, 0.07); b.stagger(0.3, 0.07); GK.emit('shake', 3); }
      // running into a set screen: you bounce off it (and at full speed you might go down)
      if (a.team !== b.team && m.phase === 'live') {
        const scr = a.in.stance && a.setT > 0.25 && !a.hasBall && a.onOffense ? a : b.in.stance && b.setT > 0.25 && !b.hasBall && b.onOffense ? b : null;
        const run = scr === a ? b : a;
        if (scr && run.speed > 2.4 && !(run.staggerT > 0)) {
          const k = scr === a ? 1 : -1; // push the runner away from the screener (a stronger screener = a harder bounce)
          const pw = GK.clamp(scr.str / run.str, 0.5, 2.4) * (GK.isPS(scr, 'wall') ? 1.5 : 1);
          run.vx = nx * k * 2.2 * pw + run.vx * 0.15; run.vy = ny * k * 2.2 * pw + run.vy * 0.15;
          run.stagger(0.4 * Math.min(1.6, pw), GK.clamp((run.speed > 4.6 ? 0.22 : 0.03) * pw, 0, 0.7)); run.offT = Math.max(run.offT, 0.45 * Math.min(1.6, pw));
          GK.emit('sfx', 'bump'); GK.emit('shake', 3); GK.emit('fx', { kind: 'dust', x: run.x, y: run.y, n: 5 }); GK.memo('SCR', scr, run);
        }
      }
      if (vrel > 2.6 && a.team !== b.team) {
        const key = a.id < b.id ? a.id + b.id : b.id + a.id;
        if (!m.contactCd.has(key)) { m.contactCd.set(key, m.time + 0.6); m.ref.contact(a, b, vrel); }
      }
    }
  }

  // ================================================================ camera (follows the play up and down the floor)
  function updateCamera(m, dt) {
    const u = m.user, ball = m.ball;
    const focus = u && !u.benched && !m.autoplay ? u : ball.holder || ball;
    const R = GK.render, fp = R.uv(focus.x, focus.y), bp = R.uv(ball.x, ball.y);
    let tv = fp.v + (bp.v - fp.v) * 0.35, tu = C.W / 2 + (fp.u - C.W / 2) * 0.35;
    // frame everybody: the box around all ten players (and the ball) decides how far the camera pulls back
    let u0 = 99, u1 = -99, v0 = 99, v1 = -99;
    for (const p of m.players) { if (p.benched) continue; const q = R.uv(p.x, p.y); u0 = Math.min(u0, q.u); u1 = Math.max(u1, q.u); v0 = Math.min(v0, q.v); v1 = Math.max(v1, q.v); }
    u0 = Math.min(u0, bp.u); u1 = Math.max(u1, bp.u); v0 = Math.min(v0, bp.v); v1 = Math.max(v1, bp.v);
    const bw = (R.bw || 236) / V.P, bh = (R.bh || 500) / V.P;
    m.fitT = GK.clamp(Math.min(bw / (u1 - u0 + 3.5), bh * 0.6 / (v1 - v0 + 5)), 0.62, 1);
    if (m.fitT < 0.99) { tv = GK.lerp(tv, (v0 + v1) / 2, 0.6); tu = GK.lerp(tu, (u0 + u1) / 2, 0.5); }
    if (C.half) { tv = GK.clamp(tv, 3.5, C.L / 2 - 3); m.fitT = Math.max(m.fitT, 0.78); } // half court: it follows the play too, inside its half
    if (u && !u.benched && !m.autoplay && fp.u < 0.6) { tu = V.U0 + (cv.width / V.P) / 2; tv = fp.v; m.fitT = Math.max(m.fitT, 0.9); } // you went over to the bench: slide all the way left so it's in view
    const k = 1 - Math.pow(0.03, dt);
    m.cam.v += (tv - m.cam.v) * k; m.cam.u += (tu - m.cam.u) * k;
  }

  // ================================================================ effects
  function updateFx(m, dt) {
    for (const f of m.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= (f.kind === 'spark' ? -0.5 : 2) * dt; }
    m.fx = m.fx.filter((f) => f.t < f.life);
    for (const f of m.floats) f.t += dt;
    m.floats = m.floats.filter((f) => f.t < 1.2);
    m.netT = m.netT.map((v) => Math.max(0, v - dt * 1.6));
    if (m.shake > 0) m.shake = Math.max(0, m.shake - dt * 14);
    for (const p of m.players) {
      if (p.stamina < 22 && p.speed > 3 && Math.random() < dt * 4) m.fx.push({ kind: 'sweat', x: p.x, y: p.y, z: p.height * 1.05, vx: GK.rand(-0.6, 0.6), vy: GK.rand(-0.3, 0.3), vz: GK.rand(0.5, 1.4), t: 0, life: 0.5 });
      if (p.zoneT > 0 && Math.random() < dt * 22) m.fx.push({ kind: 'spark', x: p.x + GK.rand(-0.3, 0.3), y: p.y + GK.rand(-0.2, 0.2), z: GK.rand(0, p.height), vx: 0, vy: 0, vz: GK.rand(0.6, 1.6), t: 0, life: 0.5 });
      if ((p.rushT > 0 && p.speed > 5)) { p.trail = p.trail || []; p.trail.push({ x: p.x, y: p.y, z: p.z, t: 0.25 }); }
      // footsteps on the hardwood (yours, and anyone close to you) and sneaker squeaks on hard cuts
      if (!GK.simulating && GK.audio && !p.benched && p.z < 0.05) {
        p.stepD = (p.stepD || 0) + p.speed * dt;
        const near = p.user || (m.user && GK.dist(p, m.user) < 7);
        if (p.speed > 1.2 && p.stepD > (p.speed > 4 ? 1.45 : 1.05)) { p.stepD = 0; if (near && (m.lastStepT || 0) < m.time - 0.06) { m.lastStepT = m.time; GK.audio.step('wood'); } }
        const a = Math.atan2(p.vy, p.vx), da = p.lastVA == null ? 0 : Math.abs(GK.angDiff(a, p.lastVA));
        if (p.speed > 3.2 && da > 1.1 && near && (p.squeakT || 0) < m.time && (m.lastSqT || 0) < m.time - 0.15) { p.squeakT = m.time + 0.6; m.lastSqT = m.time; GK.emit('sfx', 'squeak'); }
        if (p.speed > 1) p.lastVA = a;
      }
      // SP moves leave afterimages in the colour of the user's eyes (while it's active, and a moment after)
      if (p.spOn || p.spOn2 || p.spArm || p.meteorT > 0 || p.spTrailT > 0) { if (p.spTrailT > 0) p.spTrailT -= dt; p.sptr = p.sptr || []; p.sptrT = (p.sptrT || 0) - dt; if (p.sptrT <= 0) { p.sptrT = 0.045; p.sptr.push({ x: p.x, y: p.y, z: p.z, t: 0.38 }); } }
      if (p.sptr) { p.sptr.forEach((t) => (t.t -= dt)); p.sptr = p.sptr.filter((t) => t.t > 0).slice(-8); }
      if (p.zoneT > 0) { p.ztr = p.ztr || []; p.ztr.push({ x: p.x, y: p.y, z: p.z, t: 1.4 }); }
      if (p.ztr) { p.ztr.forEach((t) => (t.t -= dt)); p.ztr = p.ztr.filter((t) => t.t > 0).slice(-70); }
      if (p.trail) { p.trail.forEach((t) => (t.t -= dt)); p.trail = p.trail.filter((t) => t.t > 0).slice(-6); }
      if (p.greenT > 0) p.greenT -= dt;
    }
  }

  // ================================================================ rendering (into a small pixel buffer, scaled up crisp)
  const R = (GK.render = { k: 1, sx: 1, sy: 1, flip: true, zoom: { z: 1, ox: 0, oy: 0 } });
  let cv = null, ctx = null, scv = null, sctx = null, vcv = null, vctx = null;
  R.init = function (canvas) { scv = cv = canvas; sctx = ctx = cv.getContext('2d'); R.resize(); window.addEventListener('resize', R.resize); };
  R.resize = function () {
    const W = window.innerWidth, H = window.innerHeight;
    const k = Math.max(1, Math.min(W / 236, H / 290)); // a little closer than before
    R.k = k; scv.width = Math.round(W / k); scv.height = Math.round(H / k);
    scv.style.width = W + 'px'; scv.style.height = H + 'px';
    R.sx = W / scv.width; R.sy = H / scv.height; R.bw = scv.width; R.bh = scv.height; R.vz = 1;
    sctx.imageSmoothingEnabled = false;
    [vcv, vctx] = S.mk(Math.ceil(scv.width / 0.6), Math.ceil(scv.height / 0.6));
  };
  // ground orientation: (u, v) = across, down the screen. You attack the hoop at the top.
  R.screen = () => ({ cv: scv, ctx: sctx, w: R.bw, h: R.bh });
  R.uv = (x, y) => (R.flip ? { u: y, v: C.L - x } : { u: C.W - y, v: x });
  R.w2s = (dx, dy) => (R.flip ? { x: dy, y: -dx } : { x: -dy, y: dx });
  R.s2w = (sx, sy) => (R.flip ? { x: -sy, y: sx } : { x: sy, y: -sx });
  R.w2sAng = (a) => { const d = R.w2s(Math.cos(a), Math.sin(a)); return Math.atan2(d.y, d.x); };
  R.s2wAng = (a) => { const d = R.s2w(Math.cos(a), Math.sin(a)); return Math.atan2(d.y, d.x); };
  function camOrigin(m) {
    const P = V.P, vw = cv.width / P, vh = cv.height / P;
    let u0 = m.cam.u - vw / 2, v0 = m.cam.v - vh * 0.42;
    const gw = V.U1 - V.U0;
    u0 = gw > vw ? GK.clamp(u0, V.U0, V.U1 - vw) : V.U0 - (vw - gw) / 2;
    // the controls cover the bottom quarter: the camera may scroll past the end of the gym so the play near
    // your own basket stays above your thumbs
    v0 = GK.clamp(v0, V.V0, Math.max(V.V0, C.L + 4.6 - vh * 0.74));
    if (C.half) v0 = GK.clamp(v0, V.V0 + 0.4, Math.max(V.V0 + 0.4, C.L / 2 + 2.2 - vh * 0.8));
    return { u0, v0 };
  }
  R.proj = (m, x, y, z = 0) => { const q = R.uv(x, y), o = m._o || camOrigin(m); return { x: (q.u - o.u0) * V.P + (m._shx || 0), y: (q.v - o.v0) * V.P - z * V.ZS + (m._shy || 0) }; };
  R.projUV = (m, u, v, z = 0) => { const o = m._o || camOrigin(m); return { x: (u - o.u0) * V.P + (m._shx || 0), y: (v - o.v0) * V.P - z * V.ZS + (m._shy || 0) }; };
  R.toScreen = (m, x, y, z = 0) => { const p = R.proj(m, x, y, z), Z = R.zoom, vz = R.vz || 1; return { x: Z.ox + (p.x * vz * R.sx - Z.ox) * Z.z + (Z.sx || 0), y: Z.oy + (p.y * vz * R.sy - Z.oy) * Z.z + (Z.sy || 0) }; };

  const silCache = new WeakMap();
  function silhouette(img, col) {
    let c = silCache.get(img); if (!c) { c = { cv: S.mk(img.width, img.height)[0] }; silCache.set(img, c); }
    const x = c.cv.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, img.width, img.height); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, img.width, img.height); x.globalCompositeOperation = 'source-over';
    return c.cv;
  }
  function viewOf(p) {
    const a = R.w2sAng(p.face), c = Math.cos(a), s = Math.sin(a);
    if (Math.abs(c) > 0.72) return { view: 'side', flip: c > 0 };
    return { view: s > 0 ? 'front' : 'back', flip: false };
  }
  // build this frame's composite for a player (and remember where the ball hand is)
  function composeP(m, p) {
    if (!p._cv) p._cv = S.mk(S.CW, S.CH)[0];
    const vw = viewOf(p), pose = p.pose(), ball = m.ball;
    let aim = 0;
    if (pose === 'reach') aim = R.w2sAng(p.stealAng != null ? p.stealAng : p.face);
    if (pose === 'pass' && p.passTarget) aim = R.w2sAng(Math.atan2(p.passTarget.y - p.y, p.passTarget.x - p.x));
    if (vw.flip) aim = Math.PI - aim;
    const bounce = pose === 'dribble' ? GK.clamp((ball.z - 0.12) / (p.height * 0.5), 0, 1) : 0;
    // the dribbling hand is whichever side the ball is on, on screen
    let dribL = false;
    if (pose === 'dribble') { const left = R.proj(m, ball.x, ball.y, 0).x < R.proj(m, p.x, p.y, 0).x; dribL = vw.flip ? !left : left; }
    p._rig = S.compose(p._cv, p.look, { view: vw.view, pose: pose === 'down' ? 'idle' : pose, t: m.time + p.d.num * 0.37, phase: p.anim * Math.PI / 2.4, stride: GK.clamp(p.speed / 4.2, 0, 1), aim, bounce, dribL });
    p._vw = vw; p._pose = pose;
  }

  function render(m, dtReal) {
    if (!sctx || !gymImg) return;
    m.fitZ = GK.lerp(m.fitZ || 1, m.fitT || 1, Math.min(1, dtReal * 2.5));
    const BW = Math.round(R.bw / m.fitZ), BH = Math.round(R.bh / m.fitZ); R.vz = R.bw / BW;
    cv = { width: BW, height: BH, style: scv.style }; ctx = vctx; ctx.imageSmoothingEnabled = false;
    renderWorld(m, dtReal);
    cv = scv; ctx = sctx;
    sctx.drawImage(vcv, 0, 0, BW, BH, 0, 0, R.bw, R.bh);
    applyZoom(m, dtReal);
  }
  function renderWorld(m, dtReal) {
    m._o = null; m._shx = 0; m._shy = 0;
    m._o = camOrigin(m);
    if (m.shake) { m._shx = Math.round((Math.random() - 0.5) * m.shake); m._shy = Math.round((Math.random() - 0.5) * m.shake); }
    const P = V.P, proj = (x, y, z) => R.proj(m, x, y, z);
    ctx.fillStyle = '#17130f'; ctx.fillRect(0, 0, cv.width, cv.height);
    const o = R.projUV(m, V.U0, V.V0, 0);
    ctx.drawImage(gymImg, Math.round(o.x), Math.round(o.y));
    if (C.half) { // the other half is out of play
      const a = R.projUV(m, V.U0, C.L / 2, 0);
      ctx.fillStyle = 'rgba(10,8,6,0.55)'; ctx.fillRect(0, Math.round(a.y) + 1, cv.width, cv.height);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText('HALF COURT · 12s · CLEAR IT BEHIND THE ARC', Math.round(cv.width / 2), Math.round(a.y) + 12);
    }
    // crowd camera flashes during big moments
    if (m.camFlashT > 0) {
      const s0 = R.projUV(m, GK.gym.stands ? GK.gym.stands.u0 : 16.4, V.V0, 0).x;
      for (let i = 0; i < 6; i++) if (Math.random() < 0.5) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(Math.round(s0 + 3 + Math.random() * (cv.width - s0)), Math.round(Math.random() * cv.height), 2, 2); }
    }
    const ball = m.ball, players = m.players.filter((p) => !p.benched);
    players.forEach((p) => composeP(m, p));

    // ---- floor reflections (the varnish is glossy) and shadows
    for (const p of players) {
      const s = proj(p.x, p.y, 0);
      ctx.save(); ctx.globalAlpha = 0.09; ctx.translate(Math.round(s.x), Math.round(s.y) + 1); ctx.scale(p._vw.flip ? -1 : 1, -0.5);
      ctx.drawImage(p._cv, -S.FX, -S.FY); ctx.restore();
    }
    for (const p of players) {
      const s = proj(p.x, p.y, 0), sz = 1 - Math.min(0.5, p.z * 0.4);
      ctx.fillStyle = 'rgba(30,15,5,0.32)'; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 6 * sz, 2.4 * sz, 0, 0, Math.PI * 2); ctx.fill();
    }
    { const s = proj(ball.x, ball.y, 0), sz = 1 / (1 + ball.z * 0.35); ctx.fillStyle = 'rgba(30,15,5,0.38)'; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 3 * sz, 1.3 * sz, 0, 0, Math.PI * 2); ctx.fill(); }

    // ---- cones on the floor: steal / jump / dribble aims, and every shooter's contest cone
    const cone = (p, a, r, col, alpha) => {
      const s = proj(p.x, p.y, 0), rr = r * P, as = R.w2sAng(a);
      const g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, rr); g.addColorStop(0, `rgba(${col},0.04)`); g.addColorStop(1, `rgba(${col},${alpha})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, rr, as - Math.PI / 4, as + Math.PI / 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(${col},${Math.min(1, alpha * 2.2)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, rr, as - Math.PI / 4, as + Math.PI / 4); ctx.stroke();
    };
    for (const p of players) {
      if (p.cone) cone(p, p.cone.a, p.cone.r, p.cone.kind === 'steal' ? '255,90,70' : p.cone.kind === 'jump' ? '120,200,255' : '255,220,90', p.user ? 0.42 : 0.2);
      if (p.state === 'gather' && p.hasBall) {
        const h = C.hoop(p.attackSide), a = Math.atan2(h.y - p.y, h.x - p.x);
        const busy = m.ref.contestOf(p).pen > 0.05;
        cone(p, a, 2.4, busy ? '255,120,90' : '255,255,255', p.user ? 0.22 : 0.16);
      }
    }
    // ---- who's being guarded: inside an opponent's steal cone or defensive stance field → red glow
    for (const p of players) p._hot = (p.hasBall || p.user) && contested(m, p);
    // ---- the ball: a ring on whoever has it — white holding, blue dribbling (open to a steal), red untouchable
    //      (crossover window), green gathered to shoot; a red rim when he's being pressed
    const hb = ball.holder;
    if (hb && !hb.benched) {
      const s = proj(hb.x, hb.y, 0), col = hb.state === 'gather' || hb.state === 'shoot' || hb.state === 'layup' ? '#6aff8a' : hb.invulnT > 0 ? '#ff5a4a' : hb.dribbling ? '#5aa8ff' : '#ffffff';
      if (hb._hot) { ctx.strokeStyle = `rgba(255,60,40,${0.6 + Math.sin(m.time * 14) * 0.3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(Math.round(s.x) + 0.5, Math.round(s.y) + 0.5, 11, 4.8, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(Math.round(s.x) + 0.5, Math.round(s.y) + 0.5, 10, 4.2, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
    }
    // ---- you (yellow ring), your pass target (its colour), your defensive assignment
    const u = m.user, tgt = GK.input && GK.input.target;
    if (u && !u.benched) {
      const s = proj(u.x, u.y, 0);
      if (u._hot && !u.hasBall) { ctx.strokeStyle = `rgba(255,60,40,${0.6 + Math.sin(m.time * 14) * 0.3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(Math.round(s.x) + 0.5, Math.round(s.y) + 0.5, 9, 3.9, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; }
      ctx.strokeStyle = 'rgba(255,216,74,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(s.x) + 0.5, Math.round(s.y) + 0.5, 8, 3.4, 0, 0, Math.PI * 2); ctx.stroke();
      if (!u.onOffense && u.man && m.phase === 'live') { const s2 = proj(u.man.x, u.man.y, 0); ctx.strokeStyle = 'rgba(255,216,74,0.22)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s2.x, s2.y); ctx.stroke(); ctx.setLineDash([]); }
      if (tgt && !tgt.benched) {
        const s2 = proj(tgt.x, tgt.y, 0), pulse = 1 + Math.sin(m.time * 10) * 0.15;
        ctx.strokeStyle = tgt.d.dot || '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(Math.round(s2.x), Math.round(s2.y), 9 * pulse, 3.8 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        if (u.hasBall) { ctx.globalAlpha = 0.35; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(s.x, s.y - 8); ctx.lineTo(s2.x, s2.y - 8); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        ctx.lineWidth = 1;
      }
    }

    // ---- where a loose ball is coming down (glowing circle — go get it)
    if (!ball.holder && ball.z > 0.45 && (!ball.flight || ball.flight.kind === 'loose' || ball.flight.free) && m.phase !== 'dead') {
      const t = (ball.vz + Math.sqrt(Math.max(0, ball.vz * ball.vz + 2 * 9.81 * (ball.z - 0.15)))) / 9.81;
      const s = proj(ball.x + ball.vx * t * 0.85, ball.y + ball.vy * t * 0.85, 0), pu = 1 + Math.sin(m.time * 12) * 0.12;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 9 * pu, 4 * pu, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 8 * pu, 3.4 * pu, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // ---- the Double Zone link: a thread of light between the two
    if (m.duo && m.duo.a.zoneT > 0 && m.duo.b.zoneT > 0 && !m.duo.a.benched && !m.duo.b.benched) {
      const sa = proj(m.duo.a.x, m.duo.a.y, 1.1), sb = proj(m.duo.b.x, m.duo.b.y, 1.1), al = 0.35 + Math.sin(m.time * 7) * 0.15;
      const g = ctx.createLinearGradient(sa.x, sa.y, sb.x, sb.y); g.addColorStop(0, GK.zoneCol(m.duo.a)); g.addColorStop(1, GK.zoneCol(m.duo.b));
      ctx.globalAlpha = al; ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke();
      ctx.globalAlpha = al * 0.5; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
    }
    // ---- depth-sorted world: players, hoops (base / board / rim+net), the ball
    const items = players.map((p) => ({ v: R.uv(p.x, p.y).v, p }));
    for (const side of [0, 1]) {
      if (C.half && side !== m.teams[0].attack) continue;
      const top = R.uv(C.hoopX[side], C.hoopY).v < C.L / 2, alpha = top ? 1 : 0.24;
      const bv = R.uv(side === 0 ? -1.6 : C.L + 1.6, C.hoopY).v, brd = R.uv(C.boardX[side], C.hoopY).v, rim = R.uv(C.hoopX[side], C.hoopY).v;
      items.push({ v: bv, hoop: side, part: 'base', alpha }, { v: top ? brd : rim + 0.04, hoop: side, part: 'board', alpha }, { v: top ? rim + 0.04 : brd, hoop: side, part: 'rim', alpha });
    }
    if (!ball.holder) items.push({ v: R.uv(ball.x, ball.y).v, ball: true });
    if (GK.sideline) for (const d of GK.sideline.drawables(m)) { const o = d.bench || d.ext; if (d.bench) composeP(m, d.bench); items.push(Object.assign({ v: R.uv(o.x, o.y).v }, d)); }
    items.sort((a, b) => a.v - b.v);
    for (const it of items) {
      if (it.hoop != null) { GK.gym.drawHoop(ctx, it.hoop, it.part, proj, m.netT[it.hoop], it.alpha); continue; }
      if (it.ext) { GK.sideline.drawExt(ctx, m, it.ext, proj, viewOf); continue; }
      if (it.bench) { drawPlayer(m, it.bench, proj); continue; }
      if (it.ball) { drawBall(m, proj, null); continue; }
      drawPlayer(m, it.p, proj);
    }
    if (GK.sp && GK.sp.drawOver) GK.sp.drawOver(ctx, m, proj, P);
    // ---- particles
    for (const f of m.fx) {
      const s = proj(f.x, f.y, f.z), a = 1 - f.t / f.life;
      ctx.fillStyle = f.kind === 'sweat' ? `rgba(150,210,255,${a})` : f.kind === 'spark' ? `rgba(140,230,255,${a})` : f.kind === 'whiff' ? `rgba(255,255,255,${a * 0.7})` : f.kind === 'star' ? `rgba(255,236,120,${a})` : `rgba(230,200,160,${a * 0.7})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), f.kind === 'dust' || f.kind === 'star' ? 2 : 1, f.kind === 'spark' ? 2 : 1);
    }
    // ---- speed lines when you burst (or play in the Zone)
    if (u && !u.benched && ((u.rushT > 0 && u.speed > 5) || (u.zoneT > 0 && u.speed > 4))) {
      ctx.strokeStyle = u.zoneT > 0 ? 'rgba(160,220,255,0.35)' : 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
      const cx = cv.width / 2, cy = cv.height * 0.42;
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2, r0 = Math.max(cv.width, cv.height) * (0.45 + Math.random() * 0.1), r1 = r0 - 20 - Math.random() * 30;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }
    }
    drawWind(m, dtReal);
    // ---- meters for you: the shot release bar (2K style) and the pass power bar
    if (u && !u.benched) drawMeters(m, u, proj);
    // ---- impact flash, zone tint, vignette
    if (m.flash > 0) { ctx.fillStyle = m.cine && m.cine.tint ? `rgba(160,220,255,${m.flash * 0.5})` : `rgba(255,255,255,${m.flash * 0.55})`; ctx.fillRect(0, 0, cv.width, cv.height); }
    // an SP move: a coloured vignette with speed lines rushing to the player, fading out
    if (m.spFlash && m.spFlash.t > 0) {
      const F = m.spFlash; F.t -= dtReal; const k = Math.max(0, F.t / 0.9), c = F.p ? proj(F.p.x, F.p.y, 1) : { x: cv.width / 2, y: cv.height / 2 };
      const g = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, Math.max(cv.width, cv.height) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, F.col + Math.round(150 * k).toString(16).padStart(2, '0'));
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * k})`; ctx.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.07, r0 = 26 + ((i * 37) % 30), r1 = r0 + 40 + ((i * 53) % 80) * k; ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0); ctx.lineTo(c.x + Math.cos(a) * r1, c.y + Math.sin(a) * r1); ctx.stroke(); }
    }
    const vg = ctx.createRadialGradient(cv.width / 2, cv.height * 0.45, cv.height * 0.35, cv.width / 2, cv.height * 0.45, cv.height * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
    if (u && u.zoneT > 0) { // the Zone: the world dims — except anyone who's in it
      ctx.fillStyle = 'rgba(8,4,10,0.42)'; ctx.fillRect(0, 0, cv.width, cv.height);
      for (const p of players) if (p.zoneT > 0) drawPlayer(m, p, proj);
    }
  }

  // is p inside an opponent's steal cone / defensive stance field right now?
  function contested(m, p) {
    for (const o of m.players) {
      if (o.team === p.team || o.benched || o.state === 'down') continue;
      const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d > 2.2) continue;
      const grow = (1 + 0.25 * o.zoneK) * (1 + (o.radar.defence - 65) / 300), a = Math.atan2(dy, dx);
      if (o.cone && o.cone.kind === 'steal' && d < o.cone.r * grow && Math.abs(GK.angDiff(o.cone.a, a)) < Math.PI / 4) return true;
      if (o.state === 'steal' && d < 1.4 * grow) return true;
      if (o.in.stance && d < 1.3 * grow && Math.abs(GK.angDiff(o.face, a)) < Math.PI / 3) return true;
    }
    return false;
  }
  // the camera is alive: it always breathes a little, sways harder when you run, punches in on bursts, rolls into turns.
  // Plus the cinematic punch-in zoom (a CSS transform on the crisp canvas, centred on the action).
  function applyZoom(m, dt) {
    const Z = R.zoom; let target = 1, at = null;
    if (m.cine) { const c = m.cine, inT = Math.min(1, c.t / 0.12), outT = Math.min(1, Math.max(0, (c.dur - c.t) / 0.35)); target = 1 + (c.zoom - 1) * Math.min(inT, outT); at = c.at; }
    m.kickZ = Math.max(0, (m.kickZ || 0) - dt * 3.5);
    target *= 1 + m.kickZ * 0.045;
    Z.z += (target - Z.z) * Math.min(1, dt * 14);
    const u = m.user && !m.user.benched ? m.user : null;
    if (!at && u) at = u;
    if (at) { const s = R.proj(m, at.x, at.y, (at.z || 0) + 1); Z.ox = GK.lerp(Z.ox, s.x * R.vz * R.sx, 0.3); Z.oy = GK.lerp(Z.oy, s.y * R.vz * R.sy, 0.3); }
    const t = performance.now() / 1000, run = u ? GK.clamp((u.speed - 1.5) / 3.5, 0, 1) : 0;
    const amp = 1 + run * 3.2;
    Z.sx = Math.sin(t * 0.7) * amp + Math.sin(t * 2.1) * amp * 0.35 * run;
    Z.sy = Math.cos(t * 0.53) * amp * 0.6 + Math.abs(Math.sin(t * 7.5)) * run * 1.6;
    const lat = u ? R.w2s(u.vx, u.vy).x : 0, rollT = GK.clamp(lat * 0.09, -0.5, 0.5) + Math.sin(t * 0.4) * 0.12;
    Z.roll = GK.lerp(Z.roll || 0, rollT, Math.min(1, dt * 4));
    cv.style.transformOrigin = `${Math.round(Z.ox)}px ${Math.round(Z.oy)}px`;
    cv.style.transform = `translate(${Z.sx.toFixed(1)}px, ${Z.sy.toFixed(1)}px) rotate(${Z.roll.toFixed(2)}deg) scale(${Z.z.toFixed(3)})`;
    document.querySelector('#game').classList.toggle('cine', !!(m.cine && m.cine.letter));
  }
  // wind: streaks rushing past when you run flat out
  function drawWind(m, dt) {
    const u = m.user; if (!u || u.benched) { m.wind.length = 0; return; }
    const sp = u.speed, dir = R.w2s(u.vx, u.vy), L = Math.hypot(dir.x, dir.y) || 1;
    if (sp > 3.8 && Math.random() < dt * (sp - 3) * 14) m.wind.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, dx: -dir.x / L, dy: -dir.y / L, len: 8 + Math.random() * 14, life: 0.35, t: 0, v: 160 + sp * 30 });
    for (const w of m.wind) { w.t += dt; w.x += w.dx * w.v * dt; w.y += w.dy * w.v * dt; }
    m.wind = m.wind.filter((w) => w.t < w.life).slice(-40);
    ctx.lineWidth = 1;
    for (const w of m.wind) { const a = Math.sin(Math.PI * w.t / w.life) * 0.35; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + w.dx * w.len, w.y + w.dy * w.len); ctx.stroke(); }
  }

  function drawPlayer(m, p, proj) {
    const vw = p._vw, pose = p._pose, rig = p._rig, img = p._cv;
    const s = proj(p.x, p.y, p.z);
    let X = Math.round(s.x), Y = Math.round(s.y);
    // jolts: bumps push the avatar a pixel or two, a stagger wobbles it
    if (p.bumpT > 0) { const d = R.w2sAng(p.bumpDir || 0); X += Math.round(Math.cos(d) * p.bumpT * 8); Y += Math.round(Math.sin(d) * p.bumpT * 4); }
    if (p.staggerT > 0) X += Math.round(Math.sin(m.time * 55) * 1.5);
    const fs = vw.flip ? -1 : 1;
    // Zone / rush afterimages
    if (p.trail) for (const t of p.trail) {
      const ts = proj(t.x, t.y, t.z);
      ctx.save(); ctx.globalAlpha = 0.28 * t.t / 0.25; ctx.translate(Math.round(ts.x), Math.round(ts.y)); ctx.scale(fs, 1);
      ctx.drawImage(silhouette(img, p.zoneT > 0 ? GK.zoneCol(p) : '#ffffff'), -S.FX, -S.FY); ctx.restore();
    }
    if (p.sptr && p.sptr.length) { const col = GK.zoneCol(p); for (const t of p.sptr) { const ts = proj(t.x, t.y, t.z); ctx.save(); ctx.globalAlpha = (p.trailWeak && !(p.spOn || p.spOn2) ? 0.18 : 0.45) * t.t / 0.38; ctx.translate(Math.round(ts.x), Math.round(ts.y)); ctx.scale(fs, 1); ctx.drawImage(silhouette(img, col), -S.FX, -S.FY); ctx.restore(); } }
    // the Zone: two neon streaks off the eyes, trailing where you've been
    if (p.ztr && p.ztr.length > 1) {
      const col = GK.zoneCol(p), eyeY = rig.top + 6;
      for (const off of [-2, 2]) {
        for (let i = 1; i < p.ztr.length; i++) {
          const a = p.ztr[i - 1], b = p.ztr[i], sa = proj(a.x, a.y, a.z), sb = proj(b.x, b.y, b.z), al = (i / p.ztr.length) * (p.zoneT > 0 ? 0.9 : 0.4);
          ctx.globalAlpha = al * 0.35; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sa.x + off, sa.y + eyeY); ctx.lineTo(sb.x + off, sb.y + eyeY); ctx.stroke();
          ctx.globalAlpha = al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sa.x + off, sa.y + eyeY); ctx.lineTo(sb.x + off, sb.y + eyeY); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    const held = m.ball.holder === p;
    if (held && rig.ballBehind) drawBall(m, proj, { X, Y, p });
    // lean into the run: a fluid skew toward where you're heading on screen (subtle walking, more at a sprint)
    const svx = R.w2s(p.vx, p.vy).x;
    let leanT = pose === 'down' || p.z > 0.05 ? 0 : GK.clamp(svx / 5.5, -1, 1) * (0.05 + 0.15 * GK.clamp(p.speed / 5, 0, 1));
    if (p.fade && p.z > 0.05 && p.fadeLean != null) leanT = GK.clamp(R.w2s(Math.cos(p.fadeLean), Math.sin(p.fadeLean)).x, -1, 1) * 0.42; // a fadeaway leans hard away
    p.lean = GK.lerp(p.lean || 0, leanT, 0.12);
    ctx.save(); ctx.translate(X, Y);
    if (pose !== 'down' && Math.abs(p.lean) > 0.005) ctx.transform(1, 0, -p.lean, 1, 0, 0);
    if (pose === 'down') { ctx.rotate(Math.cos(R.w2sAng(p.face)) > 0 ? -Math.PI / 2 : Math.PI / 2); ctx.translate(S.CH * 0.22, 0); }
    const hs = p._hs = 1 + (p.r.height - 182) / 420; // taller players are a little bigger on screen (their bodies are also longer)
    ctx.scale(fs * hs, hs);
    if (p.zoneT > 0) { // the aura: a pulsing glow two pixels deep, in his own eye colour
      const sil = silhouette(img, GK.zoneCol(p)); const k = (p.zoneK < 1 ? 0.6 : 1);
      ctx.globalAlpha = (0.25 + Math.sin(m.time * 9) * 0.1) * k; for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, -2]]) ctx.drawImage(sil, -S.FX + ox, -S.FY + oy);
      ctx.globalAlpha = (0.7 + Math.sin(m.time * 20) * 0.2) * k; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(sil, -S.FX + ox, -S.FY + oy); ctx.globalAlpha = 1;
    }
    if (p._hot) { const sil = silhouette(img, '#ff3a2a'); ctx.globalAlpha = 0.55 + Math.sin(m.time * 14) * 0.3; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(sil, -S.FX + ox, -S.FY + oy); ctx.globalAlpha = 1; }
    if (p.greenT > 0) { const sil = silhouette(img, '#7cff8a'); ctx.globalAlpha = p.greenT; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(sil, -S.FX + ox, -S.FY + oy); ctx.globalAlpha = 1; }
    { const ghost = GK.sp && GK.sp.has(p, 'misdirect'); if (ghost) ctx.globalAlpha = 0.28 + Math.sin(m.time * 6) * 0.06; ctx.drawImage(img, -S.FX, -S.FY); if (ghost) ctx.globalAlpha = 1; } // Misdirection: barely there
    // gathered to shoot/pass: pulses white (that's your cue to contest)
    if (p.state === 'gather') { ctx.globalAlpha = 0.22 + 0.34 * (0.5 + 0.5 * Math.sin(p.pulse)); ctx.drawImage(silhouette(img, '#ffffff'), -S.FX, -S.FY); ctx.globalAlpha = 1; }
    if (p.invulnT > 0) { ctx.globalAlpha = 0.25; ctx.drawImage(silhouette(img, '#ffe27a'), -S.FX, -S.FY); ctx.globalAlpha = 1; }
    if (p.frzT > 0) { ctx.globalAlpha = 0.38 + Math.sin(m.time * 10) * 0.08; ctx.drawImage(silhouette(img, '#9adcff'), -S.FX, -S.FY); ctx.globalAlpha = 1; }
    if (p.injT > 0 && Math.sin(m.time * 6) > 0.6) { ctx.globalAlpha = 0.25; ctx.drawImage(silhouette(img, '#ff6a5a'), -S.FX, -S.FY); ctx.globalAlpha = 1; }
    ctx.restore();
    if (held && !rig.ballBehind) drawBall(m, proj, { X, Y, p });
    if (held && p.in.stance) { // shielding: a translucent shield over him
      const r0 = 13 + Math.sin(m.time * 6) * 0.6;
      ctx.fillStyle = 'rgba(160,210,255,0.13)'; ctx.strokeStyle = 'rgba(200,235,255,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(X, Y + rig.top * hs / 2, r0 * 0.8 * hs, r0 * 1.25 * hs, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // test aid: can the ball handler be stripped right now? green O = yes (and you're in range), white O = yes but you're
    // too far, red X = no (inside his crossover's untouchable window)
    if (held && GK.settings.stealMarks && m.user && !m.user.benched && p.team !== m.user.team && pose !== 'down') {
      const ty = Y + Math.round(rig.top * hs) - 9, u = m.user, inv = p.invulnT > 0;
      const reach = 1.3 * (0.8 + 0.2 * GK.sk(u.radar.defence)) * u.tall + 0.9;
      ctx.lineWidth = 1;
      if (inv) { ctx.strokeStyle = '#ff3a2a'; ctx.beginPath(); ctx.moveTo(X - 3, ty - 3); ctx.lineTo(X + 3, ty + 3); ctx.moveTo(X + 3, ty - 3); ctx.lineTo(X - 3, ty + 3); ctx.stroke(); }
      else { // green = in reach & ready · white = stealable but out of your reach · orange = your steal is cooling down
        ctx.strokeStyle = u.stealCd > 0 ? '#ffa03a' : GK.dist(u, p) < reach ? '#5aff7a' : 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(X, ty, 3.2, 0, Math.PI * 2); ctx.stroke();
        if (u.stealCd > 0) { ctx.beginPath(); ctx.moveTo(X, ty); ctx.arc(X, ty, 3.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - u.stealCd / (u.stealCdFor() || 1))); ctx.closePath(); ctx.fillStyle = 'rgba(255,160,58,0.55)'; ctx.fill(); }
      }
    }
    // the steal: a quick white swipe arc where the hand goes
    if (pose === 'reach' && p.stateT < 0.3) {
      const a0 = R.w2sAng(p.stealAng != null ? p.stealAng : p.face), k = p.stealDone ? 0.35 * (1 - p.stateT / 0.3) : 1 - p.stateT / 0.36, cy = Y + Math.round(rig.top * hs * 0.45), rad = 9 + (p.stealReach || 1) * 4;
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, cy, rad, a0 - 0.9, a0 + 0.9); ctx.stroke();
      ctx.strokeStyle = `rgba(160,230,255,${0.5 * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X, cy, rad + 3, a0 - 0.6, a0 + 0.6); ctx.stroke();
    }
    // stars over a staggered head
    if (p.staggerT > 0 || (pose === 'down' && p.dizzy)) {
      const ty = Y + Math.round(rig.top * hs) - 3;
      for (let i = 0; i < 3; i++) { const a = m.time * 6 + i * 2.1; ctx.fillStyle = '#ffe27a'; ctx.fillRect(Math.round(X + Math.cos(a) * 5), Math.round(ty + Math.sin(a) * 1.5), 1, 1); }
    }
    // the colour dot over each teammate (so you know who's who without reading), a marker over you
    if (pose !== 'down') {
      const ty = Y + Math.round(rig.top * hs) - 4 + Math.round(Math.sin(m.time * 3 + p.d.num) * 0.6);
      if (p.team.i === 0 && !p.user && m.teamSize > 1 && p.d.dot) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(X - 2, ty - 2, 5, 5);
        ctx.fillStyle = p.d.dot; ctx.fillRect(X - 1, ty - 1, 3, 3);
        if (GK.input && GK.input.target === p) { ctx.fillStyle = '#fff'; ctx.fillRect(X, ty - 5, 1, 2); }
      }
      if (p.user) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X - 3, ty - 2, 7, 1); ctx.fillStyle = '#ffd84a'; ctx.fillRect(X - 2, ty - 1, 5, 1); ctx.fillRect(X - 1, ty, 3, 1); ctx.fillRect(X, ty + 1, 1, 1); }
    }
  }

  // the shot meter: a bar that fills while you hold SHOOT — let go inside the green; the pass bar: hold longer = harder
  function drawMeters(m, u, proj) {
    const I = GK.input; if (!I || u.pose() === 'down') return;
    const s = proj(u.x, u.y, u.z), X = Math.round(s.x), Y = Math.round(s.y);
    const top = Y + (u._rig ? u._rig.top : -34);
    if (I.mode === 'shot' && u.state === 'gather' && u.hasBall && !u.held) {
      const w = I.window(u), f = GK.clamp(u.meterT / u.meterTf, 0, 1.15), H = 22, bx = X + 10, by = top + 2;
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(bx - 1, by - 1, 5, H + 2);
      const g0 = Math.round(by + H - (w.c + w.w) * H), g1 = Math.round(by + H - (w.c - w.w) * H);
      ctx.fillStyle = 'rgba(90,220,120,0.55)'; ctx.fillRect(bx, g0, 3, Math.max(1, g1 - g0));
      const fh = Math.round(Math.min(1, f) * H), inWin = Math.abs(f - w.c) <= w.w;
      ctx.fillStyle = inWin ? '#7cff8a' : f > w.c + w.w ? '#ff8a6a' : '#ffffff'; ctx.fillRect(bx, by + H - fh, 3, fh);
      ctx.fillStyle = '#fff'; ctx.fillRect(bx - 2, g0, 1, 1); ctx.fillRect(bx + 4, g0, 1, 1);
    }
    if (I.mode === 'shot' && u.held && u.hasBall) { // pump-faked: you're holding it — tap SHOOT to shoot, walk to step, tap a mate to pass
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(X + 8, top + 4, 15, 7); ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 6px monospace'; ctx.textAlign = 'left'; ctx.fillText('HOLD', X + 9, top + 10);
      for (let i = 0; i < 2; i++) { ctx.fillStyle = i < 2 - Math.min(2, u.steps) ? '#7cff8a' : '#ff6a5a'; ctx.fillRect(X + 9 + i * 4, top + 13, 3, 2); }
    }
    if (I.mode === 'pass' && I.passHold && u.hasBall && I.target) {
      const pw = I.power(), ideal = I.idealPower(u, I.target), W = 22, bx = X - 11, by = top - 4;
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(bx - 1, by - 1, W + 2, 5);
      ctx.fillStyle = I.target.d.dot || '#fff'; ctx.fillRect(bx, by, Math.round(pw * W), 3);
      ctx.fillStyle = '#fff'; ctx.fillRect(bx + Math.round(ideal * W), by - 2, 1, 7);
    }
  }

  function drawBall(m, proj, held) {
    const b = m.ball;
    const f = b.flight, glow = f && f.kind === 'shot' && f.perfect;
    for (let i = 0; i < b.trail.length; i++) { const t = b.trail[i], s = proj(t.x, t.y, t.z); ctx.fillStyle = glow ? `rgba(140,255,160,${0.12 + i * 0.05})` : `rgba(255,170,80,${0.08 + i * 0.03})`; ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); }
    let sx, sy;
    if (held) {
      const { X, Y, p } = held, rig = p._rig, fs = p._vw.flip ? -1 : 1, hs = p._hs || 1;
      sx = X + rig.hx * fs * hs - (p.lean || 0) * rig.hy * hs;
      if (p._pose === 'dribble') { const g = proj(p.x, p.y, 0), gb = proj(b.x, b.y, 0); sx = gb.x; sy = Math.round(g.y) + (p._vw.view === 'front' ? 1 : p._vw.view === 'back' ? -1 : 0) - b.z * V.ZS * 1.1; } // crosses hand to hand
      else sy = Y + rig.hy * hs - 1;
    } else { const s = proj(b.x, b.y, b.z); sx = s.x; sy = s.y; }
    const r = b.z > 3.4 ? 4 : b.z > 2.1 ? 3 : 2;
    const img = S.ball(r + 0.4, Math.floor(b.spin));
    ctx.drawImage(img, Math.round(sx - img.width / 2), Math.round(sy - img.height / 2));
  }
})(window.GK);
