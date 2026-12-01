// Gakusei — EVENTS: the days are never the same (Mirehollow-style). A director rolls something now and then around you:
// the lunch-bell bread rush, delinquents shaking down a first-year behind the gym, a confession on the roof, a fire drill,
// a pickpocket in the station crowd you can chase down, a bōsōzoku convoy roaring past, gang fights by the river, a cat
// stuck in a tree, street musicians, a shrine festival with stalls and fireworks, a 3-on-3 streetball tournament, Kise
// showing up at practice with his fan club, Momoi, the puppy in the box (Nigō)… and the weather (rain changes everything).
// Canon touches: Seirin's "Monday, 8:40 on the rooftop" declaration (Kuroko no Basuke), yankii/sukeban crews (GTO/Slam
// Dunk-style delinquents), the bread rush. Everything is talkable through the same chat (the AI gets told what's going on).
'use strict';
(function (GK) {
  const EV = (GK.events = { cur: null });
  const ST = GK.story, PP = GK.people, WD = GK.world, esc = GK.esc;
  const S = () => ST.S;
  const abs = () => S().day * 1440 + S().t;
  const me = () => ST.me;
  const here = () => PP.onThisMap();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const say = (p, t, s) => p && PP.bubble(p, t, s || 3);
  const toast = (t, s) => GK.emit('toast', t, s || 3);
  const pickN = (arr, n) => GK.shuffle(arr.slice()).slice(0, n);

  // ================================================================ weather (one per day, rain can start and stop)
  function weatherOf(day) {
    const r = GK.seeded((S().seed || 1) + day * 131);
    const k = r(); if (k < 0.24) { const a = 6 * 60 + Math.floor(r() * 12 * 60); return { kind: 'rain', from: a, to: a + 90 + Math.floor(r() * 360) }; }
    return { kind: k < 0.52 ? 'cloudy' : 'sunny' };
  }
  EV.weather = function () { const s = S(); if (!s) return 'sunny'; if (!s.wx || s.wx.day !== s.day) s.wx = Object.assign({ day: s.day }, weatherOf(s.day)); const w = s.wx; return w.kind === 'rain' ? (s.t >= w.from && s.t < w.to ? 'rain' : 'cloudy') : w.kind; };
  EV.rain = () => EV.weather() === 'rain';
  EV.weatherText = () => { const w = EV.weather(); return w === 'rain' ? ' (it is raining)' : w === 'cloudy' ? ' (cloudy)' : ''; };

  // ================================================================ the director
  const DEFS = {};
  let rollT = 0, lastW = null;
  EV.update = function (dt) {
    const s = S(); if (!s) return;
    s.evDone = s.evDone || {}; s.flags = s.flags || {};
    // weather changes
    const w = EV.weather(); if (lastW && w !== lastW) { if (w === 'rain') { toast('☔ It started raining.', 2.6); PP.all().forEach((p) => (p.walkK = 1.25)); } else if (lastW === 'rain') { toast('🌤 The rain stopped.', 2.2); PP.all().forEach((p) => (p.walkK = 1)); } } lastW = w;
    s.weather = w;
    if (s.day > 11 && !s.flags.nigoFound) s.flags.nigoFound = true; // Kuroko found him on his own
    // the current event
    const c = EV.cur;
    if (c) {
      if (c.def.tick) c.def.tick(c, dt);
      if (EV.cur === c && (abs() > c.until || (c.map && c.map !== me().map && !c.global))) EV.end(c.def.timeout ? c.def.timeout(c) : null);
    }
    // fixed-time events first (they don't wait for the dice)
    for (const id in DEFS) { const d = DEFS[id]; if (d.at && !EV.cur && d.at(ctx())) return EV.start(id); }
    // then a roll every ~6 game minutes
    rollT -= dt; if (rollT > 0 || EV.cur || GK.chat.active || GK.paused) return;
    rollT = 3;
    if ((s.evCool || 0) > abs()) return;
    const C = ctx(), pool = [];
    if (!s.evN || s.evN.day !== s.day) s.evN = { day: s.day };
    for (const id in DEFS) { const d = DEFS[id]; if (!d.when) continue; if (d.once && s.flags['ev_' + id]) continue; if (d.daily && s.evDone[id] === s.day) continue; if ((s.evN[id] || 0) >= (d.max || 2)) continue; const wgt = d.when(C); if (wgt > 0) pool.push([id, wgt]); }
    if (!pool.length || Math.random() > 0.3) return;
    let r = Math.random() * pool.reduce((a, [, v]) => a + v, 0);
    for (const [id, v] of pool) { r -= v; if (r <= 0) return EV.start(id); }
  };
  function ctx() {
    const s = S(), wd = ST.wd(s.day), m = me();
    return { s, t: s.t, wd, day: s.day, map: m.map, spot: ST.spot || '', per: ST.period(s.t, wd), school: ST.atSchool(m.map), town: m.map === 'town', rain: EV.rain(), weekday: wd < 5 };
  }
  EV.start = function (id) {
    const d = DEFS[id], s = S(); if (!d) return;
    const c = { id, def: d, t0: abs(), until: abs() + (d.mins || 30), map: d.global ? null : me().map, global: !!d.global, actors: [], extras: [], data: {}, desc: d.desc || d.title };
    EV.cur = c;
    if (d.once) s.flags['ev_' + id] = true;
    s.evDone[id] = s.day; if (s.evN && s.evN.day === s.day) s.evN[id] = (s.evN[id] || 0) + 1;
    const ok = d.start(c);
    if (ok === false) { EV.cur = null; cleanup(c); return; }
    if (c.marker) c.marker.evMark = '❗';
  };
  EV.end = function (outcome) {
    const c = EV.cur; if (!c) return; EV.cur = null;
    if (c.def.end) c.def.end(c, outcome);
    cleanup(c);
    S().evCool = abs() + GK.randi(20, 45);
  };
  function cleanup(c) {
    c.actors.concat(c.extras).forEach((p) => { if (!p) return; p.evMark = null; p.evGoal = null; p.evUntil = 0; p.runT = 0; p.planKey = null; });
    c.extras.forEach((p) => { if (!p.inTalk && !p.follow) PP.despawn(p); else p.despawnLater = true; });
  }
  // what the AI is told when you talk to someone caught up in it
  EV.ctxFor = function (group) {
    const c = EV.cur; if (!c) return '';
    const inv = group.filter((g) => c.actors.includes(g) || c.extras.includes(g));
    if (!inv.length && !(c.global && c.map !== null)) return '';
    return `\nWHAT IS HAPPENING RIGHT NOW: ${typeof c.desc === 'function' ? c.desc(c) : c.desc}`;
  };
  EV.resolve = function (group, text) {
    const c = EV.cur; if (!c) return;
    if (!group.some((g) => c.actors.includes(g) || c.extras.includes(g))) return;
    PP.witness(text, me().map, me().x, me().y, group, 9);
    setTimeout(() => { if (EV.cur === c) EV.end('resolved'); }, 2500);
  };
  // a teacher / the police show up: the troublemakers scatter
  EV.police = function (group) {
    const c = EV.cur, k = PP.get('kamiya');
    if (k && ST.atSchool(me().map) && k.map && Math.random() < 0.6) { // the ex-gang teacher handles it his way
      k.map = me().map; const q = pointNear(3, 6) || { x: me().x + 2, y: me().y + 1 }; k.x = q.x; k.y = q.y; k.planKey = null;
      say(k, GK.pick(['OI OI OI. Who wants a headlock?', 'Fighting on MY watch? Ramen\'s on me if you all shut up.', 'Gōda. Again? Really?']), 3.5);
      if (c) c.actors.push(k);
    }
    const bad = (c && c.data.bad ? c.data.bad : group.filter((g) => g.tone === 'delinquent' || g.gang));
    bad.forEach((p, i) => setTimeout(() => { PP.runAway(p); say(p, GK.pick(['Tch! Cops!', 'Scatter!', 'This isn\'t over!', 'RUN!']), 2); }, 300 + i * 200));
    if (c) { c.data.police = true; setTimeout(() => { if (EV.cur === c) EV.end('police'); }, 3000); }
  };
  // talk to someone in the middle of it: the event decides the opener and the options
  EV.onTalk = function (p) {
    const c = EV.cur; if (!c || !c.def.talk) return false;
    if (!c.actors.includes(p) && !c.extras.includes(p)) return false;
    return c.def.talk(c, p) !== false;
  };
  EV.onShop = function (o) { const c = EV.cur; return !!(c && c.def.shop && c.def.shop(c, o)); };
  EV.afterMatch = function (m, pm) { const c = EV.cur; if (c && c.def.afterMatch) c.def.afterMatch(c, m, pm); else if (pm && pm.bet) settleBet(m, pm); };
  // open a conversation with a specific group (and event buttons)
  function talk(group, opener, quick, title) {
    if (GK.chat.active) GK.chat.close();
    group = group.filter(Boolean);
    group.forEach((g) => { PP.ensure(g); g.inTalk = true; g.face = Math.atan2(me().y - g.y, me().x - g.x); });
    PP.converse(group, { opener, title: title || (EV.cur ? EV.cur.def.title : ''), meet: true, quick: quick ? quick.concat([{ label: 'Leave', cls: 'alt', fn: (cc) => cc.close() }]) : undefined });
  }
  EV.talk = talk;

  // ================================================================ helpers
  const pointNear = (rMin, rMax) => {
    const m = me(), mp = WD.get(m.map);
    if (m.map === 'town') return PP.streetPoint(m.x, m.y, rMax);
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, d = GK.rand(rMin, rMax), x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; if (x > 1 && y > 1 && x < mp.W - 1 && y < mp.H - 1 && !WD.solidAt(mp, x, y) && !WD.solidAt(mp, x + 0.4, y) && !WD.solidAt(mp, x - 0.4, y)) { const P = WD.path(m.map, m.x, m.y, x, y, 4000); if (P) return { x, y }; } }
    return null;
  };
  const stage = (c, p, x, y, face) => { // put someone on the event's stage (and keep them there)
    if (!p) return;
    p.map = me().map; p.x = x; p.y = y; p.path = null; p.state = 'idle'; p.sit = false; p.follow = false;
    p.evGoal = { map: p.map, x, y, spot: 'ev:' + c.id, face }; p.evUntil = c.until + 5; p.planKey = PP.keyOf(p.evGoal);
    if (face != null) p.face = face;
    if (!c.actors.includes(p) && !c.extras.includes(p)) c.actors.push(p);
  };
  const walkTo = (p, x, y, run) => { if (!p) return; p.evGoal = { map: p.map, x, y, spot: 'ev2:' + Math.random().toFixed(4) }; p.evUntil = abs() + 40; p.planKey = null; if (run) { p.runT = 8; p.runV = run; } };
  const facing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  let XN = 0;
  function extra(c, o) {
    const r = GK.seeded(Date.now() % 100000 + (XN++) * 7), fem = o.fem != null ? o.fem : r() < 0.5;
    const d = Object.assign({ id: 'x' + XN, traits: o.traits || [], fem, skin: ['#f8dcc0', '#f0c8a0', '#e8b48a', '#d0966a'][Math.floor(r() * 4)], hair: o.hair || ['#151215', '#2a1e18', '#4a3020', '#e8c860', '#c8c8c8'][Math.floor(r() * (o.old ? 5 : 4))], hairStyle: o.hairStyle || (fem ? ['long', 'bob', 'ponytail', 'wavy'] : ['short', 'neat', 'spiky', 'shaggy'])[Math.floor(r() * 4)], eye: '#2a1c14', glasses: !!o.glasses, h: o.h || (o.kid ? 130 : fem ? 158 : 172), persona: o.persona });
    const L = PP.lookOf(d, o.outfit === undefined ? null : o.outfit); if (!o.outfit) PP.casual(L, r);
    if (o.colors) Object.assign(L, o.colors);
    if (o.open) Object.assign(L, { open: true, shirt: o.shirt || '#c8202c' });
    const p = PP.spawn({ id: 'ev_' + c.id + '_' + XN, name: o.name || 'Someone', role: o.role || 'passer-by', d, look: L, tone: o.tone || 'polite', gender: fem ? 'f' : 'm', given: (o.name || 'Someone').split(' ')[0], family: (o.name || '').split(' ').slice(1).join(' ') });
    c.extras.push(p); return p;
  }
  // a delinquent stand-off: troublemakers, a victim, and you
  function standoffQuick(c, bad, victim, how) {
    return [
      { label: '✋ "Leave them alone."', fn: (cc) => { cc.send('Leave them alone.'); if (!GK.llm.on('aiStudents')) setTimeout(() => standoffOffline(c, bad, victim, 'firm'), 1400); } },
      { label: '👊 *steps in between*', fn: (cc) => cc.send('*steps in between them and stares the leader down*') },
      { label: how === 'town' ? '📢 "POLICE! Over here!"' : '📢 "Sensei! Over here!"', fn: (cc) => { cc.send(how === 'town' ? 'POLICE! Over here!' : 'Sensei! Over here! Hurry!'); setTimeout(() => { GK.chat.narrate(how === 'town' ? '🚓 A whistle from the koban — they bolt.' : '📣 Footsteps and a teacher\'s voice — they scatter.'); EV.police(bad); helped(c, victim, 1); }, 1200); } },
    ];
  }
  function standoffOffline(c, bad, victim, kind) {
    if (EV.cur !== c) return;
    const rep = GK.rep.score(), phys = S().radar.physical || 50, boss = bad.find((b) => b.boss) || bad[0];
    const backs = kind === 'firm' && (phys > 62 || rep > 20 || Math.random() < 0.35);
    if (backs) { GK.chat.narrate(`${boss.given} sizes you up… then clicks his tongue.`); setTimeout(() => { bad.forEach((b) => PP.runAway(b)); helped(c, victim, 2); GK.chat.close(); }, 1500); }
    else { GK.chat.narrate(`${boss.given} grins. "You've got a death wish."`); }
  }
  function helped(c, victim, n) {
    if (!victim) return;
    GK.trophies && GK.trophies.unlock('brave');
    PP.bond(victim.id, 4 + n); PP.memory(victim.id, `${S().name} saved me from ${c.def.title.toLowerCase()}.`, 3);
    GK.rep.add(n, `stood up for ${victim.given}`, 'brave');
    PP.witness(`${S().name} stood up to the delinquents for ${victim.name}`, me().map, me().x, me().y, [victim], 10);
    say(victim, GK.pick(['Th-thank you…!', 'You didn\'t have to… thank you.', 'I owe you one!']), 3);
    if (EV.cur === c) setTimeout(() => EV.end('helped'), 2500);
  }
  // bets on streetball games (Black Fang, street ballers)
  function settleBet(m, pm) {
    if (!pm || !pm.bet) return;
    const win = m && m.teams && m.teams[0].score > m.teams[1].score;
    S().money = Math.max(0, S().money + (win ? pm.bet : -pm.bet));
    toast(win ? `💴 You won the bet: +¥${pm.bet}` : `💸 You lost the bet: −¥${pm.bet}`, 3.5);
    if (win) GK.rep.add(1, 'beat the Black Fang at streetball', 'baller');
  }

  // ================================================================ THE EVENTS
  // ---- the bread rush (lunch bell)
  DEFS.bread = {
    title: 'Bread rush', mins: 14, daily: true, desc: 'The lunch bell just rang and half the school is stampeding toward the school store for the limited yakisoba bread.',
    at: (C) => C.weekday && C.school && C.t >= 12 * 60 + 20 && C.t < 12 * 60 + 23 && (C.map === '1F' || C.map === '2F') && C.s.evDone.bread !== C.day,
    start(c) {
      const f = WD.find('School store'); if (!f) return false;
      const run = here().filter((p) => p.kind === 'student' && !p.inTalk && !p.follow).slice(0, 26);
      run.forEach((p, i) => { const q = WD.freePoint(f.map, f.s.x0, f.s.y0, f.s.x1, f.s.y1); p.evGoal = { map: f.map, x: q.x, y: q.y, spot: 'School store' }; p.evUntil = c.until; p.planKey = null; p.runT = 9; p.runV = 5 + Math.random(); if (i % 4 === 0) setTimeout(() => say(p, GK.pick(['BREAD!!', 'Out of my way!', 'YAKISOBA BREAD IS MINE!', 'Not today, second-years!']), 2.2), 300 + i * 90); c.actors.push(p); });
      GK.emit('banner', { text: '🥖 BREAD RUSH', sub: 'The school store\'s yakisoba bread is limited — RUN', kind: 'big' }); GK.emit('shake', 2);
    },
    shop(c, o) {
      if (o.shop !== 'store' || c.data.tried) return false;
      c.data.tried = true; GK.paused = true;
      GK.mini.run('react', { title: 'Grab the bread!', sub: 'A wall of elbows. Hit it on green.', secs: 20 }, (f) => {
        GK.paused = false;
        if (f > 0.55) { S().inv.push('🥖 Legendary yakisoba bread'); GK.fight.heal(15); GK.rep.add(1, 'won the bread war', 'lucky'); PP.witnessHere(`${S().name} snatched the last yakisoba bread from the bread rush`); toast('🥖 You got the LAST yakisoba bread! (+15 HP)', 3.2); }
        else toast('😩 Sold out. Someone\'s waving the last one at you from across the room.', 3);
      });
      return true;
    },
  };
  // ---- Monday, 8:40 on the rooftop (KnB): first-years shout their goals to the whole school
  DEFS.declaration = {
    title: 'Monday 8:40 on the roof', mins: 15, once: true, global: true, desc: 'Seirin basketball club tradition: on the roof at 8:40 on a Monday the first-years shout their goal for the year to the entire school assembled below. If you fail it, you confess to your crush… naked. Riko organised it.',
    at: (C) => C.wd === 0 && C.day > 1 && C.s.flags.firstTraining && C.t >= 8 * 60 + 25 && C.t < 8 * 60 + 50,
    start(c) {
      if (S().t < 8 * 60 + 35) { PP.get('riko') && GK.phone && (PP.st('riko') || {}).num ? GK.phone.receive('riko', 'Monday 8:40. ROOF. First-years only. Don\'t be late — Seirin tradition!') : toast('📣 Riko: "Monday, 8:40, the roof! First-years — be there!"', 4); }
      c.data.wait = true;
    },
    tick(c) {
      const t = S().t;
      if (c.data.wait && me().map === 'roof' && t >= 8 * 60 + 30) { c.data.wait = false; scene(c); }
      if (c.data.wait && t >= 8 * 60 + 50) { c.data.wait = false; PP.bond('riko', -3); toast('📣 You hear shouting from the roof… the first-years did their declaration without you. Riko will remember.', 4); EV.end('missed'); }
    },
  };
  function scene(c) {
    const f = WD.find('Rooftop'), cast = ['riko', 'kagami', 'kuroko', 'furihata', 'fukuda', 'kawahara'].map(PP.get).filter(Boolean);
    cast.forEach((p, i) => stage(c, p, 40 + i * 1.6, 28.6, Math.PI / 2));
    GK.emit('banner', { text: '8:40 · THE ROOF', sub: 'The whole school is looking up', kind: 'big' });
    setTimeout(() => say(PP.get('kagami'), 'CLASS 1-B, KAGAMI TAIGA! I\'M GONNA BEAT THE GENERATION OF MIRACLES AND BE NUMBER ONE IN JAPAN!!', 4), 1200);
    setTimeout(() => talk(cast.slice(0, 3), [{ who: 'riko', say: 'Your turn! Shout it so the WHOLE school hears — and if you don\'t achieve it, you confess to your crush. Naked. ♡' }], [
      { label: '📣 "We\'ll win the Winter Cup!"', fn: (cc) => declare(cc, 'We\'ll win the Winter Cup!') },
      { label: '📣 "I\'ll beat the Generation of Miracles!"', fn: (cc) => declare(cc, 'I\'ll beat the Generation of Miracles!') },
      { label: '📣 "I\'ll be Seirin\'s ace!"', fn: (cc) => declare(cc, 'I\'ll become Seirin\'s ace!') },
    ], '8:40 · THE ROOF'), 4200);
  }
  function declare(cc, text) {
    cc.send(text.toUpperCase());
    const s = S(); s.flags.declaration = text; GK.trophies && GK.trophies.unlock('declare');
    PP.all().filter((p) => p.kind === 'student' || p.kind === 'seirin' || p.kind === 'teacher').forEach((p) => { if (p.met) PP.memory(p.id, `Heard ${s.name} shout from the roof: "${text}"`, 2); });
    s.rumors.push({ text: `the transfer student shouted from the roof: "${text}"`, day: s.day, heat: 3, known: PP.all().filter((p) => p.kind === 'student').map((p) => p.id) });
    GK.rep.add(2, 'declared a goal from the roof', 'bold');
    setTimeout(() => { GK.chat.narrate('Kuroko steps up, takes a breath… and nobody hears a thing. "…I\'ll write it down instead."'); }, 1600);
    setTimeout(() => { GK.chat.narrate('📣 "WHAT IS GOING ON UP THERE?!" — Takeda-sensei bursts through the door. You all get an hour of lecture.'); S().t += 20; }, 3600);
    setTimeout(() => { if (EV.cur && EV.cur.id === 'declaration') EV.end('done'); s.rumors.push({ text: 'someone painted "I\'ll make you #1 in Japan" across the sports field overnight — it\'s Kuroko\'s handwriting', day: s.day + 1, heat: 3, known: PP.team().map((p) => p.id) }); }, 6000);
  }
  // ---- delinquents shaking down a first-year (school) / a passer-by (street)
  DEFS.extort = {
    title: 'Shakedown', mins: 25,
    desc: (c) => `${c.data.bad.map((b) => b.name).join(', ')} (delinquents) have cornered ${c.data.victim.name} and are extorting money ("lend us some cash, yeah?"). The victim is scared. The player just walked up.`,
    when: (C) => (C.school && C.per !== 'class' && C.per !== 'class2' && C.map !== 'gym' && C.map !== 'canteen' ? 0.7 : 0) + (C.town && (C.t > 17 * 60 || C.wd >= 5) ? 0.6 : 0),
    start(c) {
      const town = me().map === 'town';
      let bad = PP.all().filter((p) => p.gang === (town ? 'street' : 'school') && !p.inTalk && !p.follow);
      if (!town) bad = bad.filter((p) => !p.boss || Math.random() < 0.4);
      bad = pickN(bad, GK.randi(2, 3)); if (bad.length < 2) return false;
      const victim = pickN(here().filter((p) => (p.kind === 'student' || p.kind === 'citizen') && !p.gang && !p.inTalk && !p.follow && !p.walker && (p.tone === 'shy' || p.tone === 'nerd' || p.tone === 'polite' || GK.hasTrait(p.d, 'coward') || Math.random() < 0.3)), 1)[0];
      if (!victim) return false;
      const q = pointNear(7, 13); if (!q) return false;
      stage(c, victim, q.x, q.y, 0);
      bad.forEach((b, i) => { const a = (i / bad.length) * 6.283; stage(c, b, q.x + Math.cos(a) * 1.1, q.y + Math.sin(a) * 0.9, facing({ x: q.x + Math.cos(a) * 1.1, y: q.y + Math.sin(a) * 0.9 }, q)); });
      c.data = { bad, victim, town }; c.marker = bad[0];
      say(bad[0], GK.pick(['Oi. Lend us ¥1000, yeah? We\'ll pay you back~', 'Jump. Let\'s hear the coins.', 'You walked past without bowing. That\'s a fine.']), 4);
      setTimeout(() => say(victim, GK.pick(['P-please, that\'s my lunch money…', 'I d-don\'t have anything…', '…']), 3), 1600);
      toast(`❗ ${town ? 'Someone\'s getting shaken down' : 'Delinquents are cornering a student'} nearby…`, 3.2);
    },
    tick(c) { if (Math.random() < 0.004) say(GK.pick(c.data.bad), GK.pick(['Hah? Didn\'t hear you.', 'Pockets. Now.', '*shoves him into the wall*', 'Tch, crybaby.']), 2.4); },
    talk(c, p) {
      const { bad, victim, town } = c.data;
      talk(bad.concat(victim), [{ who: bad[0].id, say: GK.pick(['Hah? What are YOU looking at, gaijin?', 'Walk away. This doesn\'t concern you.', 'Oh? The foreign basketball guy. Wanna donate too?']) }], standoffQuick(c, bad, victim, town ? 'town' : 'school'));
    },
    timeout(c) { const v = c.data.victim; if (v) { PP.memory(v.id, 'Got my money taken by delinquents. Nobody helped.', 1); S().rumors.push({ text: `${v.name} got shaken down by ${c.data.bad[0].name}'s crew`, day: S().day, heat: 1.5, known: [v.id] }); } return 'timeout'; },
  };
  // ---- bullying in the halls
  DEFS.bully = {
    title: 'Bullying', mins: 15,
    desc: (c) => `${c.data.bad.map((b) => b.name).join(' and ')} are bullying ${c.data.victim.name} in the hallway — knocking their books down, mocking them. People pretend not to see.`,
    when: (C) => (C.map === '1F' || C.map === '2F') && (C.per === 'lunch' || C.per === 'morning' || (C.weekday && C.t > 15 * 60 + 20 && C.t < 17 * 60)) ? 0.9 : 0,
    start(c) {
      const studs = here().filter((p) => p.kind === 'student' && !p.gang && !p.inTalk && !p.follow);
      const bad = pickN(studs.filter((p) => GK.hasTrait(p.d, 'prankster') || GK.hasTrait(p.d, 'hotheaded') || p.tone === 'delinquent' || p.tone === 'sarcastic'), 2);
      const victim = pickN(studs.filter((p) => !bad.includes(p) && (p.tone === 'shy' || p.tone === 'nerd' || GK.hasTrait(p.d, 'introvert') || GK.hasTrait(p.d, 'clumsy'))), 1)[0];
      if (bad.length < 2 || !victim) return false;
      const q = pointNear(6, 12); if (!q) return false;
      stage(c, victim, q.x, q.y, 0); bad.forEach((b, i) => stage(c, b, q.x + (i ? 1.1 : -1.1), q.y + 0.3, facing({ x: q.x + (i ? 1.1 : -1.1), y: q.y }, q)));
      c.data = { bad, victim }; c.marker = victim;
      say(bad[0], GK.pick(['*knocks the books out of their hands* Oops~', 'Hey, four-eyes, what\'s that you\'re reading? Lame.', 'Why do you even come to school?']), 4);
      setTimeout(() => say(victim, '…', 2), 1800);
      toast('❗ Someone\'s being picked on in the hallway', 2.8);
    },
    talk(c, p) { const { bad, victim } = c.data; talk(bad.concat(victim), [{ who: bad[0].id, say: GK.pick(['What? We\'re just playing around.', 'Mind your own business, transfer student.']) }], standoffQuick(c, bad, victim, 'school')); },
  };
  // ---- the Black Fang come looking for YOU (town, at night)
  DEFS.gangCall = {
    title: 'Black Fang', mins: 12,
    desc: 'The Black Fang (bōsōzoku gang) walked up to the player in the street at night — they\'ve heard about the "foreign basketball guy" and want to see if he\'s tough, or make him pay a "toll".',
    when: (C) => C.town && (C.t > 19 * 60 + 30 || C.t < 60) ? 0.7 : 0,
    start(c) {
      const gang = pickN(PP.all().filter((p) => p.gang === 'street' && !p.inTalk), 3); if (gang.length < 2) return false;
      const q = pointNear(10, 16); if (!q) return false;
      gang.forEach((g, i) => { stage(c, g, q.x + i * 0.9, q.y, 0); walkTo(g, me().x + (i - 1) * 1.1, me().y + 1.4, 3.2); });
      c.data = { bad: gang }; c.marker = gang[0];
      say(gang[0], GK.pick(['Oi oi. Seirin\'s foreigner, right?', 'Hey, tall guy. Got a sec?', 'That\'s him. The basketball gaijin.']), 3);
      toast('❗ A gang in long coats is walking straight at you', 3);
    },
    tick(c) { const g = c.data.bad[0]; if (!c.data.met && g && dist(g, me()) < 2.4 && !GK.chat.active) { c.data.met = true; DEFS.gangCall.talk(c, g); } },
    talk(c) { c.data.met = true; const g = c.data.bad; talk(g, [{ who: g[0].id, say: GK.pick(['This street has a toll. ¥3000. Or… you play us. 1-on-1, ¥3000 on it.', 'People say you\'re tough. I don\'t see it.', 'You lost? This is Black Fang turf after dark.']) }], [
      { label: '🏀 "Let\'s play for it."', fn: (cc) => { cc.send('Fine. Let\'s settle it on a court. ¥3000.'); setTimeout(() => { GK.chat.close(); S().pendingBet = 3000; PP.pickup([g[0]], '1v1'); }, 1600); } },
      { label: '💴 Pay ¥3000', fn: (cc) => { const s = S(); const n = Math.min(3000, s.money); s.money -= n; GK.chat.narrate(`💸 −¥${n}`); cc.send('*hands over the money*'); GK.rep.add(-1, 'paid off the Black Fang', 'pushover'); setTimeout(() => { GK.chat.close(); EV.end('paid'); }, 1500); } },
      { label: '🏃 Run', fn: (cc) => { cc.close(); toast('You bolt into the crowd!', 2); GK.rep.add(-0.5, 'ran from the Black Fang', 'coward'); EV.end('ran'); } },
    ]); },
  };
  // ---- a gang fight (the Black Fang vs the Red Lotus) by the river / in an alley
  DEFS.gangFight = {
    title: 'Gang fight', mins: 22, global: false,
    desc: 'Two bōsōzoku gangs — the Black Fang (purple coats) and the Red Lotus (red coats) — are brawling. Fists, shouting, someone\'s bleeding. The police will come eventually.',
    when: (C) => C.town && (C.t > 20 * 60 || C.t < 60) ? 0.5 : 0,
    start(c) {
      const fang = pickN(PP.all().filter((p) => p.gang === 'street' && !p.inTalk && !p.follow), 3); if (fang.length < 2) return false;
      const q = pointNear(9, 15); if (!q) return false;
      const lotus = [0, 1, 2].map((i) => extra(c, { fem: false, name: GK.pick(['Gōki', 'Ren', 'Shō', 'Tora', 'Jin', 'Ryū']) + ' (Red Lotus)', role: 'delinquent (Red Lotus)', tone: 'delinquent', hairStyle: GK.pick(['slick', 'mohawk', 'spiky']), hair: GK.pick(['#c8202c', '#e8c860', '#151215']), colors: { jersey: '#8a1a1a', trim: '#f4f4f4', shorts: '#1a1a22' }, persona: 'A member of the Red Lotus, rivals of the Black Fang. Loud, violent, loyal to his gang.' }));
      fang.forEach((g, i) => stage(c, g, q.x - 1.2, q.y + (i - 1) * 1.1, 0)); lotus.forEach((g, i) => stage(c, g, q.x + 1.2, q.y + (i - 1) * 1.1, Math.PI));
      c.data = { bad: fang.concat(lotus), fang, lotus }; c.marker = fang[0];
      toast('❗ Shouting… a gang fight is breaking out!', 3); GK.emit('shake', 2);
    },
    tick(c) {
      if (Math.random() < 0.02) { const a = GK.pick(c.data.bad); say(a, GK.pick(['*punch*', 'GAAAH!', 'BLACK FANG FOREVER!', 'RED LOTUS!!', '*headbutt*', 'Is that all?!', '*crash*']), 1.6); a.recT = 0.5; if (dist(a, me()) < 14) GK.emit('shake', 1.5); }
      if (!c.data.cops && abs() - c.t0 > 15) { c.data.cops = true; toast('🚓 Police whistles — the gangs scatter', 2.6); EV.police(c.data.bad); }
    },
    talk(c, p) { const side = c.data.fang.includes(p) ? c.data.fang : c.data.lotus; talk(side, [{ who: side[0].id, say: GK.pick(['Stay out of this unless you\'re fighting!', 'You picking a side?!', 'MOVE, civilian!']) }], [
      { label: '👊 Jump in', fn: (cc) => cc.send('*throws myself into the brawl*') },
      { label: '📢 "Cops are coming!"', fn: (cc) => { cc.send('THE COPS ARE COMING!'); setTimeout(() => { GK.chat.close(); EV.police(c.data.bad); GK.rep.add(0.5, 'broke up a gang fight', 'brave'); }, 1000); } },
    ]); },
    end(c) { PP.witness('the Black Fang and the Red Lotus had a huge brawl by the river last night', 'town', me().x, me().y, [], 30); },
  };
  // ---- the bōsōzoku convoy: PARARIRA~
  DEFS.boso = {
    title: 'Bōsōzoku', mins: 2, desc: 'A bōsōzoku motorcycle convoy roared past, horns blaring.',
    when: (C) => C.town && (C.t > 21 * 60 || C.t < 90) ? 0.6 : 0,
    start(c) { if (!WD.traffic.convoy(me())) return false; toast('🏍️ PARARIRA~♪ A bōsōzoku convoy roars past!', 3); GK.emit('shake', 3); },
  };
  // ---- a confession (you see one… or one is for you)
  DEFS.confession = {
    title: 'A confession', mins: 12,
    desc: (c) => `${c.data.a.name} is confessing their feelings to ${c.data.b.name} — it took them weeks to work up the courage.`,
    when: (C) => C.school && (C.spot.includes('Roof') || C.spot.includes('gym') || C.spot.includes('Courtyard') || C.spot.includes('Park')) && (C.per === 'lunch' || (C.weekday && C.t > 15 * 60 + 20 && C.t < 18 * 60)) ? 1 : 0,
    start(c) {
      const st = here().filter((p) => p.kind === 'student' && !p.gang && !p.inTalk && !p.follow);
      const a = GK.pick(st); const b = a && GK.pick(st.filter((q) => q !== a && q.gender !== a.gender)); if (!a || !b) return false;
      const q = pointNear(6, 11); if (!q) return false;
      stage(c, a, q.x - 0.7, q.y, 0); stage(c, b, q.x + 0.7, q.y, Math.PI);
      c.data = { a, b }; c.marker = a;
      setTimeout(() => say(a, GK.pick(['I-I\'ve liked you since the entrance ceremony! Please go out with me!', 'Th-this is for you! *holds out a letter with both hands*', 'I… I like you! A lot!']), 4.5), 1200);
      setTimeout(() => { if (EV.cur !== c) return; const yes = Math.random() < 0.5; say(b, yes ? GK.pick(['…Okay. Yes. ♡', 'Me too… I\'ve liked you too.']) : GK.pick(['I\'m sorry… I see you as a friend.', 'S-sorry! I have someone I like!']), 4); setTimeout(() => say(a, yes ? '!!!' : '…I see. Thank you for listening.', 3), 1700); PP.witness(`${a.name} confessed to ${b.name} — and got ${yes ? 'a YES' : 'turned down'}`, me().map, me().x, me().y, [], 12); }, 5200);
    },
  };
  // a letter in your shoe locker: someone is waiting for you behind the gym after school
  DEFS.loveLetter = {
    title: 'A letter in your shoe locker', mins: 60 * 10, once: false, global: true,
    desc: (c) => `${c.data.who.name} left a love letter in the player's shoe locker and is now waiting behind the gym to confess in person. They are extremely nervous.`,
    when: (C) => C.weekday && C.map === '1F' && C.spot.includes('genkan') && C.t < 9 * 60 && GK.rep.score() > -20 && !(C.s.flags.letterDay > C.day - 6) ? 0.9 : 0,
    start(c) {
      const s = S(); const pool = PP.all().filter((p) => p.kind === 'student' && !p.gang && (GK.hasTrait(p.d, 'flirt') || ((PP.st(p.id) || {}).bond || 0) > 8 || p.tone === 'shy'));
      const who = GK.pick(pool); if (!who) return false;
      s.flags.letterDay = s.day; c.data = { who };
      c.until = abs() + (16 * 60 + 15 - s.t);
      GK.emit('banner', { text: '💌 A LETTER', sub: '"Please come behind the gym after school. I have something to tell you."', kind: 'big' });
      S().inv.push('💌 A letter (unsigned)');
    },
    tick(c) {
      const s = S(), w = c.data.who;
      if (s.t >= 15 * 60 + 20 && !c.data.placed && w) { c.data.placed = true; const f = WD.find('Behind the gym'); const q = WD.freePoint(f.map, f.s.x0, f.s.y0, f.s.x1, f.s.y1); w.evGoal = { map: f.map, x: q.x, y: q.y, spot: 'Behind the gym' }; w.evUntil = c.until; w.planKey = null; w.evMark = '💌'; c.actors.push(w); }
    },
    talk(c, p) {
      if (p !== c.data.who) return false;
      talk([p], [{ who: p.id, say: GK.pick(['Y-you came… I… I\'ve been watching you play since you transferred. I like you! Please go out with me!', 'Th-thank you for coming. I wrote that letter. I… really like you.']) }], [
        { label: '💗 "…Yes."', fn: (cc) => { cc.send('…Yes. I\'d like that.'); const st = PP.ensure(p); st.label = 'dating'; GK.trophies && GK.trophies.unlock('dating'); PP.bond(p.id, 10); PP.memory(p.id, `${S().name} said YES behind the gym.`, 5); PP.witness(`${S().name} is going out with ${p.name}!`, me().map, me().x, me().y, [p], 12); setTimeout(() => EV.end('yes'), 2000); } },
        { label: '🙇 "I\'m sorry…"', fn: (cc) => { cc.send('I\'m really sorry… I can\'t.'); PP.bond(p.id, -2); PP.memory(p.id, `Confessed to ${S().name}. They turned me down gently.`, 4); setTimeout(() => EV.end('no'), 2000); } },
      ], 'BEHIND THE GYM');
    },
    timeout(c) { const w = c.data.who; if (w && c.data.placed) { PP.bond(w.id, -5); PP.memory(w.id, `Waited behind the gym for ${S().name} until dark. They never came.`, 4); } return 'stood up'; },
  };
  // ---- Kise visits Seirin's gym (with his fan club)
  DEFS.kise = {
    title: 'Kise\'s visit', mins: 35, once: true,
    desc: 'Kise Ryōta (Kaijō, Generation of Miracles, part-time model) showed up at Seirin\'s practice with a crowd of screaming fangirls to "take Kurokocchi back" to Kaijō. Kuroko politely refuses. Kise is itching to test the new guys 1-on-1.',
    when: (C) => C.map === 'gym' && C.weekday && C.t > 15 * 60 + 20 && C.t < 17 * 60 && C.day >= 3 && !C.s.done[C.day].train ? 3 : 0,
    start(c) {
      const k = PP.get('kise'); if (!k) return false;
      stage(c, k, 8, 15, 0); c.marker = k;
      for (let i = 0; i < 9; i++) { const g = extra(c, { fem: true, outfit: 'sailor', name: 'A Kise fan', role: 'Kise fan', tone: 'dramatic' }); stage(c, g, 3 + (i % 3) * 1.2, 9 + Math.floor(i / 3) * 1.4, 0); if (i % 3 === 0) setTimeout(() => say(g, GK.pick(['KISE-KUN!!', 'Kyaaa~!', 'He\'s so tall!!', 'Sign my notebook!']), 2.5), 600 + i * 300); }
      setTimeout(() => say(k, 'Kurokocchi~! Long time no see! Come to Kaijō with me!', 4), 1200);
      setTimeout(() => say(PP.get('kuroko'), 'No, thank you.', 3), 3600);
      setTimeout(() => say(PP.get('kagami'), 'Oi, model boy. Play me.', 3), 5600);
      GK.emit('banner', { text: 'KISE RYŌTA', sub: 'Kaijō · Generation of Miracles', kind: 'big' });
    },
    talk(c, p) {
      const k = PP.get('kise'); if (p !== k) return false;
      talk([k, PP.get('kuroko')].filter(Boolean), [{ who: 'kise', say: 'Oh! You\'re the transfer student everyone\'s talking about~ You any good?' }], [{ label: '🏀 1-on-1 with Kise', cls: 'go', fn: (cc) => { cc.send('Play me. 1-on-1.'); setTimeout(() => { GK.chat.close(); PP.pickup([k], '1v1'); }, 1500); } }]);
    },
  };
  // ---- Momoi visits
  DEFS.momoi = {
    title: 'Momoi\'s visit', mins: 25, once: true,
    desc: 'Momoi Satsuki (Tōō\'s manager and data genius, Aomine\'s childhood friend) showed up at Seirin\'s gym to see "Tetsu-kun" — she hugs Kuroko, Riko is furious and the two coaches size each other up.',
    when: (C) => C.map === 'gym' && C.weekday && C.t > 15 * 60 + 20 && C.t < 17 * 60 && C.day >= 8 && !C.s.done[C.day].train ? 1.5 : 0,
    start(c) {
      const m = PP.get('momoi'), k = PP.get('kuroko'); if (!m || !k) return false;
      stage(c, m, Math.max(3, k.x - 1), k.y, 0); c.marker = m;
      setTimeout(() => say(m, 'Tetsu-kuuun~! ♡ *hugs Kuroko*', 3.5), 800);
      setTimeout(() => say(PP.get('riko'), 'Excuse me?! Who let Tōō\'s manager in here?!', 3.5), 3000);
      setTimeout(() => say(PP.get('kagami'), 'Kuroko… you have a GIRLFRIEND?!', 3), 5200);
    },
  };
  // ---- the puppy in the box (Nigō)
  DEFS.nigo = {
    title: 'A puppy in a box', mins: 120, once: true,
    desc: 'A husky puppy in a soggy cardboard box by the school gate. Its eyes look EXACTLY like Kuroko\'s.',
    when: (C) => C.map === '1F' && C.day >= 3 && !C.s.flags.nigoFound && (C.rain || C.per === 'morning' || C.t > 15 * 60) ? 2 : 0,
    start(c) {
      const d = PP.get('nigo'); if (!d) return false;
      stage(c, d, 50.5, 84, Math.PI / 2); c.marker = d; c.data.dog = d;
      toast('❗ You hear tiny whimpering near the front gate…', 3);
    },
    talk(c, p) {
      if (p !== c.data.dog) return false;
      talk([p], [{ who: 'narrator', say: 'A husky puppy, soaked, in a box that says "please take care of him". It stares at you with blank, uncannily familiar eyes.' }], [
        { label: '🐕 Take him to the gym', cls: 'go', fn: (cc) => { S().flags.nigoFound = true; cc.close(); PP.startFollow(p); toast('🐕 The puppy follows you. Kagami is going to LOVE this.', 3); EV.end('found'); } },
      ], 'THE FRONT GATE');
    },
    timeout(c) { S().flags.nigoFound = true; S().rumors.push({ text: 'Kuroko brought a puppy to practice — it looks exactly like him. Kagami screamed', day: S().day, heat: 2, known: PP.team().map((p) => p.id) }); },
  };
  // ---- the fire drill
  DEFS.fireDrill = {
    title: 'Fire drill', mins: 22, global: true,
    desc: 'A fire drill: the alarm rang and everyone has to gather on the sports field by class. Teachers are counting heads.',
    when: (C) => C.weekday && C.school && (C.per === 'class' || C.per === 'class2') && C.map !== 'gym' && C.s.evDone.fireDrill == null ? 0.6 : 0,
    start(c) {
      GK.emit('banner', { text: '🚨 FIRE DRILL', sub: 'Everyone out to the sports field!', kind: 'ref' }); GK.emit('shake', 2);
      const f = WD.find('Sports field');
      PP.all().filter((p) => (p.kind === 'student' || p.kind === 'seirin' || p.kind === 'teacher' || p.id === 'riko') && p.map && ST.atSchool(p.map) && !p.follow && !p.gang).forEach((p) => { const q = WD.freePoint(f.map, f.s.x0 + 4, f.s.y0 + 4, f.s.x1 - 4, f.s.y1 - 4); p.evGoal = { map: f.map, x: q.x, y: q.y, spot: 'Sports field' }; p.evUntil = c.until; p.planKey = null; p.sit = false; p.runT = 3; p.runV = 3.6; c.actors.push(p); });
      c.data.need = true;
    },
    tick(c) {
      if (c.data.need && ST.spot && ST.spot.includes('Sports field')) { c.data.need = false; toast('✔ You made it to the field. Takeda-sensei ticks your name.', 2.4); }
      if (c.data.need && abs() - c.t0 > 12) { c.data.need = false; GK.rep.add(-1, 'skipped the fire drill', 'unreliable'); toast('😠 You didn\'t show up for the fire drill. Takeda-sensei noticed.', 3); }
    },
    end() { PP.relocateAll(); },
  };
  // ---- the pickpocket: chase him down!
  DEFS.thief = {
    title: 'Pickpocket', mins: 6,
    desc: (c) => `A pickpocket snatched ${c.data.victim ? c.data.victim.name + '\'s' : 'someone\'s'} wallet and is running away through the crowd.`,
    when: (C) => C.town && C.t > 9 * 60 && C.t < 22 * 60 ? 0.8 : 0,
    start(c) {
      const victim = pickN(here().filter((p) => p.kind === 'citizen' && !p.gang && !p.inTalk && dist(p, me()) < 14 && dist(p, me()) > 4), 1)[0]; if (!victim) return false;
      const th = extra(c, { fem: false, name: 'Pickpocket', role: 'thief', tone: 'sarcastic', colors: { jersey: '#2a2a30', trim: '#5a5a62' }, hairStyle: 'shaggy', persona: 'A young pickpocket who just stole a wallet. Panicking, cornered.' });
      th.map = me().map; th.x = victim.x + 0.8; th.y = victim.y; c.data = { victim, th, t: 0 }; c.marker = th;
      say(victim, 'THIEF!! MY WALLET!!', 3); toast('❗ THIEF! Catch him — sprint at him!', 3.2); GK.emit('shake', 2);
      victim.evGoal = { map: victim.map, x: victim.x, y: victim.y, spot: 'ev:thief' }; victim.evUntil = c.until; c.actors.push(victim);
    },
    tick(c, dt) {
      const th = c.data.th; if (!th || c.data.done) return;
      c.data.t -= dt;
      if (c.data.t <= 0) { c.data.t = 1.2; const a = Math.atan2(th.y - me().y, th.x - me().x), q = PP.streetPoint(th.x + Math.cos(a) * 14, th.y + Math.sin(a) * 14, 6); th.evGoal = { map: th.map, x: q.x, y: q.y, spot: 'run' + Math.random().toFixed(3) }; th.evUntil = c.until; th.planKey = null; th.runT = 2; th.runV = me().run ? 5.4 : 5.8; }
      const d = dist(th, me());
      if (d < 1.1) { c.data.done = true; th.recT = 3; th.evGoal = { map: th.map, x: th.x, y: th.y, spot: 'caught' }; GK.emit('shake', 5); GK.emit('sfx', 'bump'); GK.emit('banner', { text: 'GOT HIM!', sub: 'You tackle the pickpocket', kind: 'big' }); const v = c.data.victim; setTimeout(() => { PP.bond(v.id, 8); GK.rep.add(2, 'caught a pickpocket', 'hero'); S().money += 2000; toast('💴 The owner insists on giving you ¥2000 as thanks.', 3); PP.witness(`${S().name} chased down a pickpocket in the street and tackled him`, me().map, me().x, me().y, [], 14); say(v, 'Thank you!! Thank you so much!', 3); EV.end('caught'); }, 900); }
      if (d > 45) { c.data.done = true; toast('He got away…', 2); EV.end('escaped'); }
    },
  };
  // ---- a cat stuck in a tree
  DEFS.cat = {
    title: 'Cat in a tree', mins: 30,
    desc: 'A kid is crying under a tree — their cat climbed up and can\'t get down.',
    when: (C) => (C.town || C.map === '1F') && C.t > 8 * 60 && C.t < 18 * 60 && !C.rain ? 0.6 : 0,
    start(c) {
      const m = WD.get(me().map), tree = m.obj.filter((o) => o.type === 'tree' && dist({ x: o.x, y: o.y }, me()) < 18 && dist({ x: o.x, y: o.y }, me()) > 5).sort(() => Math.random() - 0.5)[0]; if (!tree) return false;
      const kid = extra(c, { fem: Math.random() < 0.5, kid: true, name: 'A crying kid', role: 'kid', tone: 'dramatic', persona: 'A little kid (7) whose cat Mochi is stuck in a tree. Crying, hopeful when someone tall shows up.' });
      stage(c, kid, tree.x + 0.5, tree.y + 1.5, -Math.PI / 2); c.marker = kid; c.data = { tree, kid };
      say(kid, 'Mochiii… come doooown… *sniff*', 4); toast('❗ A kid is crying under a tree', 2.6);
    },
    talk(c, p) { if (p !== c.data.kid) return false; talk([p], [{ who: p.id, say: 'M-Mochi went up and now she\'s scared… you\'re really tall! Can you get her?' }], [{ label: '🌳 Climb up', cls: 'go', fn: (cc) => { cc.close(); GK.paused = true; GK.mini.run('react', { title: 'Climb the tree', sub: 'Grab each branch on green', secs: 20 }, (f) => { GK.paused = false; if (f > 0.45) { toast('🐈 You got Mochi down! The kid hugs you.', 3); GK.rep.add(1, 'saved a cat from a tree', 'kind'); PP.witnessHere(`${S().name} climbed a tree to save a kid\'s cat`); EV.end('saved'); } else { GK.fight.setHp(GK.fight.hp() - 8); toast('You slip and land on your back. (−8 HP) Mochi looks unimpressed.', 3); } }); } }]); },
  };
  EV.draw = function (x, m, cx, cy) { // the cat up in its tree
    const c = EV.cur; if (!c || c.id !== 'cat' || !c.data.tree || m.id !== me().map) return;
    const X = c.data.tree.x * 16 - cx + 8, Y = c.data.tree.y * 16 - cy - 30, wig = Math.sin(performance.now() / 200) > 0.8 ? 1 : 0;
    x.fillStyle = '#e8a050'; x.fillRect(X - 3, Y, 7, 4); x.fillRect(X + 2, Y - 3, 4, 4); x.fillStyle = '#1a1a1a'; x.fillRect(X + 3, Y - 2, 1, 1); x.fillRect(X + 5, Y - 2, 1, 1); x.fillStyle = '#e8a050'; x.fillRect(X - 5, Y - 1 - wig, 2, 3);
  };
  // ---- street performers (crowd gathers)
  DEFS.busker = {
    title: 'Street performer', mins: 40,
    desc: (c) => `A street ${c.data.kind} is performing and a little crowd has gathered around.`,
    when: (C) => C.town && (C.spot.includes('Station') || C.spot.includes('Shopping') || C.spot.includes('Streets')) && C.t > 12 * 60 && C.t < 22 * 60 ? 0.8 : 0,
    start(c) {
      const kind = GK.pick(['guitarist', 'dancer', 'magician', 'drummer']); const q = pointNear(6, 12); if (!q) return false;
      const b = extra(c, { name: GK.pick(['Hikaru', 'Sora', 'Yūki', 'Mai', 'Kenji']) + ` (${kind})`, role: 'street ' + kind, tone: 'cheerful', persona: `A street ${kind} performing for tips near the station. Dreams of making it big; friendly, theatrical.` });
      stage(c, b, q.x, q.y, Math.PI / 2); c.marker = b; c.data = { b, kind };
      here().filter((p) => p.kind === 'citizen' && !p.gang && !p.inTalk && !p.follow && dist(p, q) < 30).slice(0, 9).forEach((p, i) => { const a = Math.PI * (0.15 + 0.7 * (i / 8)); p.evGoal = { map: p.map, x: q.x + Math.cos(a) * 2.6, y: q.y + Math.sin(a) * 2, spot: 'ev:busk' + i, face: a + Math.PI }; p.evUntil = c.until; p.planKey = null; c.actors.push(p); });
      toast(`🎵 A street ${kind} draws a crowd nearby`, 2.4);
    },
    tick(c) { if (Math.random() < 0.02) say(c.data.b, c.data.kind === 'guitarist' ? GK.pick(['♪ ~ ♫', '♪ yume wo~ ♪', '♫♫♫']) : c.data.kind === 'dancer' ? GK.pick(['*spins on one hand*', '*freezes mid-air*', 'Hup!']) : c.data.kind === 'magician' ? GK.pick(['Pick a card…', 'Ta-daaa!', '*pulls a coin from behind a kid\'s ear*']) : GK.pick(['*BA-DUM TSS*', '*drum roll*']), 2.2); if (Math.random() < 0.01) { const a = GK.pick(c.actors); a && say(a, GK.pick(['Woooo!', '*claps*', 'Encore!']), 1.6); } },
    talk(c, p) { if (p !== c.data.b) return false; talk([p], [{ who: p.id, say: 'Thanks for watching! Tips keep the dream alive~' }], [{ label: '💴 Tip ¥500', fn: (cc) => { if (S().money < 500) return GK.chat.narrate('Not enough money.'); S().money -= 500; cc.send('*drops ¥500 in the case*'); PP.bond(p.id, 3); } }, { label: '🕺 Join in', fn: (cc) => { cc.close(); GK.paused = true; GK.mini.run('react', { title: 'Show them your moves', sub: 'Hit every beat on green', secs: 20 }, (f) => { GK.paused = false; if (f > 0.6) { toast('🎉 The crowd goes wild!', 3); GK.rep.add(1, 'stole the show at a street performance', 'fun'); PP.witnessHere(`${S().name} jumped into a street performance and killed it`); } else toast('…the crowd claps politely.', 2.4); }); } }]); },
  };
  // ---- a lost tourist / a grandma with heavy bags (walk them there)
  DEFS.guide = {
    title: 'Someone needs help', mins: 30,
    desc: (c) => `${c.data.p.name} is lost / struggling and asked the player for help getting to ${c.data.to}.`,
    when: (C) => C.town && C.t > 9 * 60 && C.t < 20 * 60 ? 0.7 : 0,
    start(c) {
      const tour = Math.random() < 0.5, to = tour ? GK.pick(['Tokyo Metropolitan Gym', 'Shrine', 'Hospital']) : GK.pick(['Shopping street', 'Konbini', 'Station plaza']);
      const q = pointNear(4, 8); if (!q) return false;
      const p = extra(c, tour ? { name: GK.pick(['Emma', 'Lucas', 'Sofia', 'Noah']) + ' (tourist)', role: 'tourist', tone: 'cheerful', persona: 'A lost foreign tourist with a paper map and a huge backpack; speaks English and broken Japanese; relieved to meet another foreigner.' } : { fem: true, old: true, hair: '#c8c8c8', name: 'Grandma Fujimoto', role: 'grandma', tone: 'polite', persona: 'A tiny grandma carrying two heavy shopping bags; sweet, chatty, gives snacks to anyone who helps.' });
      stage(c, p, q.x, q.y, facing(q, me())); c.marker = p; c.data = { p, to, tour };
      say(p, tour ? 'Excuse me! Sumimasen! Do you speak English?' : 'Oh dear, oh dear… these bags…', 3);
    },
    tick(c) { const p = c.data.p; if (!p.follow || c.data.done) return; const f = WD.find(c.data.to); if (f && f.map === me().map && me().x >= f.s.x0 - 2 && me().x < f.s.x1 + 2 && me().y >= f.s.y0 - 2 && me().y < f.s.y1 + 3) { c.data.done = true; p.follow = false; S().companions = (S().companions || []).filter((x) => x !== p.id); say(p, c.data.tour ? 'THANK YOU! Arigatō! Here, a lucky charm from Kyoto!' : 'Thank you, dear. Here, take some senbei~', 3.5); S().inv.push(c.data.tour ? '🧧 Omamori (lucky charm)' : '🍘 Senbei from grandma'); GK.rep.add(1, 'helped someone in town', 'kind'); setTimeout(() => EV.end('helped'), 2500); } },
    talk(c, p) { if (p !== c.data.p) return false; talk([p], [{ who: p.id, say: c.data.tour ? `I'm trying to get to the ${c.data.to}… my map makes no sense!` : `Could you help an old lady to the ${c.data.to}? My back isn't what it was…` }], [{ label: '🚶 "Follow me."', cls: 'go', fn: (cc) => { cc.close(); PP.startFollow(p); c.until = abs() + 60; toast(`Take them to: ${c.data.to}`, 3); } }]); },
  };
  // ---- the shrine festival (every other Saturday evening): stalls, yukata, fireworks
  DEFS.matsuri = {
    title: 'Summer festival', mins: 60 * 5, global: true,
    desc: 'The shrine festival (matsuri): food stalls, lanterns, people in yukata, goldfish scooping, and fireworks at 8 pm.',
    at: (C) => C.wd === 5 && Math.floor(C.day / 7) % 2 === 1 && C.t >= 17 * 60 && C.t < 21 * 60 + 30 && C.s.evDone.matsuri !== C.day,
    start(c) { c.until = abs() + (22 * 60 - S().t); toast('🏮 The shrine festival is on tonight! (the Shrine, in the park)', 4); EV.festival = true; },
    end() { EV.festival = false; },
  };
  EV.festival = false;
  EV.stall = function (o) {
    if (!EV.festival) { toast('The stall is closed. (Festival nights: every other Saturday)', 2.4); return; }
    const s = S();
    if (o.stall === 'goldfish') { if (s.money < 300) return toast('¥300 a go'); s.money -= 300; GK.paused = true; GK.mini.run('eagle', { title: 'Goldfish scooping', sub: 'Follow the fish… ¥300', secs: 20 }, (f) => { GK.paused = false; if (f > 0.6) { s.inv.push('🐟 A goldfish in a bag'); toast('🐟 You scooped a goldfish!', 3); } else toast('The paper scoop tears. Classic.', 2.4); }); return; }
    if (o.stall === 'shoot') { if (s.money < 400) return toast('¥400 a go'); s.money -= 400; GK.paused = true; GK.mini.run('react', { title: 'Shooting gallery', sub: 'Cork gun — fire on green', secs: 20 }, (f) => { GK.paused = false; if (f > 0.7) { s.inv.push('🧸 A giant teddy bear'); toast('🧸 Top prize! A giant teddy bear.', 3); PP.witnessHere(`${s.name} won the top prize at the festival shooting gallery`); } else toast('A consolation candy.', 2.4); }); return; }
    const food = { takoyaki: ['🐙 Takoyaki', 500, 15], yakisoba: ['🍝 Yakisoba', 500, 15], candy: ['🍭 Cotton candy', 300, 6], kakigori: ['🍧 Kakigōri', 300, 6] }[o.stall];
    if (food) { if (s.money < food[1]) return toast('Not enough money'); s.money -= food[1]; GK.fight.heal(food[2]); s.inv.push(food[0]); toast(`${food[0]} — ¥${food[1]}`, 2); }
  };
  // fireworks over the town on festival nights
  const sparks = [];
  EV.sky = function (x, m, BW, BH) {
    if (!EV.festival || m.id !== 'town') return;
    // the stalls and the lantern strings glow
    const cx = ST.me.x * 16 - BW / 2, cy = ST.me.y * 16 - BH * 0.46;
    x.globalCompositeOperation = 'lighter';
    for (const o of m.obj) if (o.stall) { const X = (o.x + o.w / 2) * 16 - cx, Y = o.y * 16 - cy; if (X < -80 || X > BW + 80 || Y < -80 || Y > BH + 80) continue; const g = x.createRadialGradient(X, Y, 3, X, Y, 60); g.addColorStop(0, 'rgba(255,170,90,0.42)'); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(X - 60, Y - 60, 120, 120); }
    for (let k = 0; k < 14; k++) { const X = (186 + k * 2.1) * 16 - cx, Y = 169.5 * 16 - cy + Math.sin(k * 0.9) * 3; if (X < -10 || X > BW + 10 || Y < -10 || Y > BH + 10) continue; x.fillStyle = k % 2 ? 'rgba(255,90,70,0.9)' : 'rgba(255,220,150,0.9)'; x.fillRect(X - 2, Y - 3, 5, 6); }
    x.globalCompositeOperation = 'source-over';
    if (S().t < 19 * 60 + 30 || S().t > 21 * 60) return;
    if (Math.random() < 0.04) { const X = GK.rand(30, BW - 30), Y = GK.rand(40, BH * 0.35), col = GK.pick(['#ff5a7a', '#ffd84a', '#7ad8ff', '#a8ff7a', '#e87aff']); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; sparks.push({ x: X, y: Y, vx: Math.cos(a) * GK.rand(40, 70), vy: Math.sin(a) * GK.rand(40, 70), t: 1.4, col }); } GK.emit('sfx', 'land'); }
    x.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.t -= 1 / 60; if (p.t <= 0) { sparks.splice(i, 1); continue; } p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 30 / 60; x.globalAlpha = Math.min(1, p.t); x.fillStyle = p.col; x.fillRect(p.x, p.y, 2, 2); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  };
  // ---- the weekend 3-on-3 streetball tournament (riverside court)
  DEFS.streetball = {
    title: '3-on-3 streetball tournament', mins: 60 * 4, global: true,
    desc: 'A 3-on-3 streetball tournament at the riverside court: street teams, a DJ, a crowd. Entry is free; prize ¥10,000.',
    at: (C) => C.wd === 5 && Math.floor(C.day / 7) % 2 === 0 && C.t >= 12 * 60 + 30 && C.t < 15 * 60 && C.s.evDone.streetball !== C.day,
    start(c) { c.until = abs() + (17 * 60 - S().t); c.data.round = 0; toast('🏀 3-on-3 STREETBALL TOURNAMENT at the riverside court today — prize ¥10,000!', 4.5); },
    tick(c) { if (c.data.host || me().map !== 'town') return; const f = WD.find('Riverside court'); const h = extra(c, { name: 'DJ Kaz (organiser)', role: 'tournament organiser', tone: 'cheerful', colors: { jersey: '#e8b830', trim: '#151517' }, persona: 'The loud organiser of the riverside 3-on-3 tournament, part-time DJ.' }); h.map = 'town'; stage(c, h, f.s.x0 + 2, f.s.y0 + 1.5, Math.PI / 2); c.data.host = h; h.evMark = '🏀'; },
    talk(c, p) {
      if (p !== c.data.host) return false;
      const mates = PP.all().filter((q) => q.follow && !q.dog).slice(0, 2);
      talk([p], [{ who: p.id, say: c.data.round ? `Round ${c.data.round + 1}! Ready?` : 'YO! 3-on-3, single elimination, three wins takes the ¥10,000! Got a team?' }], [{ label: `🏀 Play round ${c.data.round + 1}${mates.length < 2 ? ' (we\'ll find you teammates)' : ''}`, cls: 'go', fn: (cc) => { cc.close(); streetGame(c, mates); } }]);
    },
    afterMatch(c, m, pm) {
      if (!pm || pm.kind !== 'pickup' || !pm.street3) return;
      const win = m && m.teams && m.teams[0].score > m.teams[1].score;
      if (!win) { toast('Knocked out. The crowd still cheers for you.', 3); GK.rep.add(0.5, 'played in the streetball tournament', 'baller'); EV.end('out'); return; }
      c.data.round++;
      if (c.data.round >= 3) { S().money += 10000; S().inv.push('🏆 Riverside 3-on-3 champion'); GK.rep.add(3, 'won the riverside 3-on-3 tournament', 'baller'); GK.emit('banner', { text: '🏆 CHAMPIONS', sub: 'Riverside 3-on-3 · +¥10,000', kind: 'big' }); PP.witness(`${S().name} won the riverside 3-on-3 streetball tournament`, 'town', me().x, me().y, [], 40); EV.end('won'); }
      else toast(`✔ Round ${c.data.round} won! Talk to DJ Kaz for the next game.`, 3);
    },
  };
  function streetGame(c, mates) {
    const tm = (i) => extra(c, { fem: false, name: GK.pick(['Shun', 'Kaito', 'Ren', 'Jay', 'Marcus', 'Dai', 'Kenzo', 'Tomo']) + ' (street)', role: 'street baller', tone: GK.pick(['cocky', 'cheerful', 'cold']), colors: { jersey: ['#c8202c', '#2a6ae8', '#151517', '#3aa86a'][(c.data.round + i) % 4], trim: '#f4f4f4' }, persona: 'A streetballer in the riverside tournament; flashy, trash-talking.' });
    const mine = mates.slice(0, 2); while (mine.length < 2) { const t = tm(mine.length + 5); t.map = 'town'; t.x = me().x; t.y = me().y; mine.push(t); }
    const theirs = [0, 1, 2].map((i) => { const t = tm(i); t.map = 'town'; t.x = me().x + 2; t.y = me().y; return t; });
    S().pendingStreet3 = true;
    ST.playMatch({ n: 3, mine: mine.map((p) => p.id), theirs: theirs.map((p) => p.id), court: 'street', minutes: 2, homeDef: { id: 'street', name: 'You', jp: '自分', short: 'YOU', jersey: '#f4f4f4', trim: '#2a2a30', shorts: '#2a2a30', num: '#2a2a30', paint: 'rgba(232,184,48,0.35)' }, awayDef: { id: 'street2', name: `Round ${c.data.round + 1}`, jp: '相手', short: 'R' + (c.data.round + 1), jersey: '#2a2a30', trim: '#e8b830', shorts: '#1a1a1e', num: '#e8b830', paint: 'rgba(42,42,48,0.4)' }, kind: 'pickup' });
  }
  // ---- club recruitment (the first days of the school year)
  DEFS.recruit = {
    title: 'Club recruitment', mins: 25, daily: true,
    desc: 'Club recruitment week: every club has a booth in the courtyard and is yelling at first-years. Riko and Koganei run the basketball booth.',
    when: (C) => C.day <= 4 && C.weekday && C.map === '1F' && (C.per === 'lunch' || C.per === 'morning') ? 4 : 0,
    start(c) {
      const f = WD.find('Courtyard'); const studs = here().filter((p) => p.kind === 'student' && !p.gang && !p.inTalk && !p.follow && p.club && p.club !== 'going-home club').slice(0, 10);
      studs.forEach((p, i) => { const x = f.s.x0 + 3 + (i % 5) * 9, y = f.s.y0 + 3 + Math.floor(i / 5) * 8; stage(c, p, x, y, Math.PI / 2); setTimeout(() => say(p, `Join the ${p.club} club!` + GK.pick(['', ' We have snacks!', ' Beginners welcome!', ' PLEASE, we need members!']), 3), 400 + i * 350); });
      const r = PP.get('riko'), k = PP.get('koganei'); if (r) { stage(c, r, f.s.x0 + 24, f.s.y1 - 4, Math.PI / 2); setTimeout(() => say(r, 'BASKETBALL CLUB! Aiming for the top of Japan! …Only serious people need apply!', 4), 1500); } if (k) stage(c, k, f.s.x0 + 26, f.s.y1 - 4, Math.PI / 2);
      toast('📣 Club recruitment in the courtyard!', 2.6);
    },
  };
  // ---- the morning uniform check at the gate
  DEFS.uniform = {
    title: 'Uniform check', mins: 20, daily: true,
    desc: 'The disciplinary committee and a teacher are checking uniforms and hair colour at the front gate. The delinquents are arguing that their bleached hair is "natural".',
    when: (C) => C.weekday && C.map === '1F' && C.t > 7 * 60 + 40 && C.t < 8 * 60 + 15 && C.spot.includes('gate') ? 2 : 0,
    start(c) {
      const t = PP.get('takeda'), f = WD.find('Front gate'); if (!f) return false;
      const ins = extra(c, { fem: true, outfit: 'sailor', name: 'Disciplinary committee', role: 'disciplinary committee', tone: 'serious', glasses: true, hairStyle: 'hime', persona: 'Head of the disciplinary committee: glasses, armband, a clipboard and zero tolerance.' });
      stage(c, ins, 46, 86, -Math.PI / 2); if (t) stage(c, t, 50, 86, -Math.PI / 2); c.marker = ins;
      const g = PP.get('goda'); if (g && g.map === '1F') { stage(c, g, 47.5, 84.6, Math.PI / 2); setTimeout(() => say(g, 'Hah?! This colour is NATURAL!', 3), 1200); setTimeout(() => say(ins, 'Your roots are black, Gōda-senpai.', 3), 3000); }
      say(ins, 'Uniform check! Collars closed, no dyed hair!', 3);
    },
    talk(c, p) { if (p.role !== 'disciplinary committee') return false; talk([p], [{ who: p.id, say: GK.pick(['Hmm… your hair — is that natural? Foreigners… right. Fine. Fix your collar.', 'You may pass. Don\'t run in the halls.']) }]); },
  };
  // ---- the swimming class… and the boys "peeking" through the pool fence
  DEFS.poolPeek = {
    title: 'Swimming class', mins: 18, daily: true,
    desc: (c) => `A girls' swimming class is on at the pool, and ${c.data.boys.map((b) => b.given).join(', ')} are crouched at the pool fence "just looking". If anyone notices, it's over for them.`,
    when: (C) => C.weekday && C.map === '1F' && (C.per === 'class' || C.per === 'class2') && !C.rain ? 1.2 : 0,
    start(c) {
      const st = PP.all().filter((p) => p.kind === 'student' && !p.inTalk && !p.follow && !p.gang);
      const girls = pickN(st.filter((p) => p.gender === 'f'), 8), boys = pickN(st.filter((p) => p.gender === 'm' && (p.tone === 'airhead' || p.tone === 'delinquent' || GK.hasTrait(p.d, 'prankster') || GK.hasTrait(p.d, 'flirt') || Math.random() < 0.15)), 3);
      if (girls.length < 4 || boys.length < 2) return false;
      girls.forEach((g, i) => { g.map = '1F'; g.look = Object.assign({}, g.look, { outfit: null, jersey: '#1d2b5a', trim: '#1d2b5a', shorts: '#1d2b5a', num: '#1d2b5a', n: '' }); g._cv = null; g._swim = true; const x = 70 + (i % 4) * 5, y = i < 4 ? 12 : 17; stage(c, g, x, y, Math.PI / 2); });
      boys.forEach((b, i) => { b.map = '1F'; stage(c, b, 61.6, 9 + i * 3.2, 0); });
      c.data = { girls, boys }; c.marker = boys[0];
      setTimeout(() => say(boys[0], 'Shh! Don\'t push!', 2.4), 1000); setTimeout(() => say(boys[1], 'I can\'t see anything from here…', 2.4), 2600);
      toast('❗ Something suspicious is going on by the pool fence…', 3);
    },
    tick(c) {
      if (c.data.caught || abs() - c.t0 < 9) return;
      c.data.caught = true;
      const g = GK.pick(c.data.girls); say(g, 'KYAAAA!! PERVERTS AT THE FENCE!!', 3); GK.emit('shake', 3);
      c.data.boys.forEach((b, i) => setTimeout(() => { say(b, GK.pick(['RUN!!', 'It wasn\'t me!', 'I was looking at the WATER!']), 2); PP.runAway(b); }, 500 + i * 250));
      const meNear = dist(me(), { x: 61.6, y: 12 }) < 6;
      PP.witness(`${c.data.boys.map((b) => b.name).join(' and ')} got caught peeking at the girls' swimming class${meNear ? ` — and ${S().name} was right there with them` : ''}`, '1F', 70, 14, [], 40);
      if (meNear) { GK.rep.add(-2, 'was caught by the pool fence during swimming class', 'pervert'); toast('😳 You were right there. Everyone saw you.', 3); }
      setTimeout(() => { if (EV.cur === c) EV.end('caught'); }, 4000);
    },
    talk(c, p) { if (!c.data.boys.includes(p)) return false; talk(c.data.boys, [{ who: c.data.boys[0].id, say: 'Shhh! Get down, you\'re too tall! They\'ll see you!' }], [{ label: '🙈 Walk away', fn: (cc) => { cc.close(); EV.cur && (EV.cur.data.left = true); } }, { label: '📢 "Sensei! Over here!"', fn: (cc) => { cc.send('SENSEI! THERE ARE PEEPERS AT THE POOL!'); setTimeout(() => { GK.chat.close(); c.data.boys.forEach((b) => { PP.runAway(b); PP.bond(b.id, -4); }); GK.rep.add(1, 'reported the peepers', 'decent'); EV.end('reported'); }, 1200); } }]); },
    end(c) { (c.data.girls || []).forEach((g) => { if (g._swim) { g.look = GK.lookWithEdits(g.id, g.baseLook); g._cv = null; g._swim = false; } }); },
  };
  // ---- a gaggle of fans spots you after a big game (rep-based)
  DEFS.fans = {
    title: 'Fans', mins: 10,
    desc: 'A few students recognised the player from basketball and want a photo / an autograph.',
    when: (C) => (C.school || C.town) && GK.rep.score() > 30 && C.per !== 'class' && C.per !== 'class2' ? 0.6 : 0,
    start(c) {
      const fans = pickN(here().filter((p) => (p.kind === 'student' || p.kind === 'citizen') && !p.gang && !p.inTalk && !p.follow && dist(p, me()) < 16), 3); if (fans.length < 2) return false;
      fans.forEach((p, i) => { walkTo(p, me().x + (i - 1) * 1.1, me().y + 1.3, 3); c.actors.push(p); setTimeout(() => say(p, GK.pick(['It\'s HIM! Seirin\'s new guy!', 'Can I get a photo?!', 'You were amazing in the last game!']), 3), 900 + i * 500); });
      c.marker = fans[0];
    },
  };

  // ================================================================ the stalls at the shrine, the umbrella, the rain overlay
  EV.drawRain = function (x, m, BW, BH) {
    if (!m.outdoor || !EV.rain()) return;
    x.fillStyle = 'rgba(30,40,70,0.18)'; x.fillRect(0, 0, BW, BH);
    x.strokeStyle = 'rgba(200,215,255,0.45)'; x.lineWidth = 1; x.beginPath();
    const t = performance.now() / 1000;
    for (let i = 0; i < 140; i++) { const X = ((i * 97.3 + t * 160 * (1 + (i % 3) * 0.2)) % (BW + 60)) - 30, Y = ((i * 61.7 + t * 520 * (1 + (i % 5) * 0.1)) % (BH + 40)) - 20; x.moveTo(X, Y); x.lineTo(X - 3, Y + 11); }
    x.stroke();
  };
})(window.GK);
