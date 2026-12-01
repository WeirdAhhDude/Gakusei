// Gakusei — SCHOOL MODE. Walk the school; the student body lives its day around you.
// • ~40 students in black uniforms (gakuran / sailor), each a placeholder: a class, a club, a tone (cheerful, shy,
//   sarcastic, delinquent…) and a little "brain" (mood, how much they like you, what they've heard, what they saw).
// • They follow the school day: arrive, sit in class, scatter at lunch (cafeteria, rooftop, courtyard, park), go to
//   their clubs, go home. Idle ones bunch up and GOSSIP — rumors spread from mouth to mouth, and some are about you
//   (your games, your ankle-breakers, you sprinting through the halls).
// • They WITNESS things (you barging into someone, you chatting with someone…) and remember it.
// • TALK to one: a Mirehollow-style dialog. They get a name. Write anything. REMEMBER them and they become an official
//   character: the AI (if on) writes their character sheet from your conversation and what they've been through.
//   Everyone you remember is in the JOURNAL with where they were last seen.
// • In the gym: PLAY a match, then come back to school.
'use strict';
(function (GK) {
  const SC = (GK.school = { on: false });
  const SM = GK.schoolMap, S = GK.sprites;
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc;
  const PS = 16;
  const MIN_PER_SEC = 1.2; // school clock speed: game minutes per real second

  // ---------------------------------------------------------------- the student body (seeded: the same school every time)
  const FAM = ['Sato', 'Suzuki', 'Takahashi', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Yamaguchi', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi', 'Shimizu', 'Yamazaki', 'Abe', 'Ikeda', 'Hashimoto', 'Ishikawa', 'Ogawa', 'Okada', 'Hasegawa', 'Fujita', 'Goto', 'Murakami', 'Sakamoto', 'Saito', 'Fukuda', 'Ota', 'Nishimura', 'Fujii', 'Kaneko', 'Miura', 'Nakajima', 'Harada', 'Kudo'];
  const BOY = ['Haruto', 'Sota', 'Yuto', 'Riku', 'Kaito', 'Minato', 'Yuma', 'Itsuki', 'Takumi', 'Daiki', 'Kenta', 'Shota', 'Ryota', 'Kazuki', 'Sho', 'Kota', 'Naoki', 'Yamato', 'Hayato', 'Tsubasa'];
  const GIRL = ['Yui', 'Hina', 'Mei', 'Rin', 'Sakura', 'Aoi', 'Yuna', 'Koharu', 'Mio', 'Akari', 'Nanami', 'Saki', 'Riko', 'Miyu', 'Ayaka', 'Haruka', 'Natsuki', 'Kaede', 'Chihiro', 'Emi'];
  const TONES = ['cheerful', 'shy', 'sarcastic', 'serious', 'gossip', 'delinquent', 'airhead', 'nerd', 'sporty', 'cold', 'polite', 'dramatic'];
  const CLUBS = [['basketball', 'Gym'], ['volleyball', 'Gym'], ['swimming', 'Pool'], ['track', 'Sports field'], ['kendo', 'Kendo dojo'], ['art', 'Art club'], ['literature', 'Literature club'], ['music', 'Music room'], ['science', 'Science lab'], ['going-home club', null]];
  const CLASSES = ['1-A', '1-B', '1-C', '2-A', '2-B', '2-C', '3-A', '3-B'];
  const SKINS = ['#f8dcc0', '#f4d2b2', '#f0c8a0', '#e8b48a', '#e0a878', '#d0966a', '#b87a52'];
  const HAIRS = ['#151215', '#151215', '#1c1a1e', '#2a1e18', '#3a2a22', '#4a3020', '#6a4228', '#8a5a30', '#c89a50', '#e8c860', '#b83a2a', '#2a3048', '#d8d4cc'];
  const EYES = ['#2a1c14', '#3a2a1a', '#4a3a2a', '#5a8ad8', '#6a9a5a', '#8a6a3a', '#9a5ad8'];
  const BOYHAIR = ['short', 'spiky', 'neat', 'buzz', 'shaggy', 'slick', 'fluffy', 'up', 'bowl', 'mohawk', 'short', 'neat'];
  const GIRLHAIR = ['long', 'hime', 'ponytail', 'twintails', 'bob', 'bun', 'short', 'long', 'ponytail'];
  function makeStudents() {
    const r = GK.seeded(2026), out = [];
    for (let i = 0; i < 40; i++) {
      const g = r() < 0.5 ? 'f' : 'm', club = CLUBS[Math.floor(r() * CLUBS.length)];
      const st = {
        id: 'st' + i, gender: g, cls: CLASSES[i % CLASSES.length], tone: TONES[Math.floor(r() * TONES.length)], club: club[0], clubSpot: club[1],
        given: (g === 'f' ? GIRL : BOY)[Math.floor(r() * 20)], family: FAM[Math.floor(r() * FAM.length)],
        look: { skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * (r() < 0.85 ? 7 : HAIRS.length))], hairStyle: (g === 'f' ? GIRLHAIR : BOYHAIR)[Math.floor(r() * (g === 'f' ? GIRLHAIR : BOYHAIR).length)], eye: EYES[Math.floor(r() * EYES.length)], glasses: r() < 0.14, band: null, outfit: g === 'f' ? 'sailor' : 'gakuran', h: g === 'f' ? 150 + Math.floor(r() * 18) : 162 + Math.floor(r() * 22) },
        brain: { mood: r() * 0.6 - 0.1, likesYou: 0, nosy: r(), brave: r() },
        known: [], memories: [], met: false, remembered: false,
      };
      if (st.tone === 'delinquent' && g === 'm' && r() < 0.6) st.look.hairStyle = GK.pick(['slick', 'mohawk', 'spiky']);
      S.lookKey(st.look);
      out.push(st);
    }
    // the ones you've remembered keep who they became
    const cast = GK.store.get('cast', []);
    cast.forEach((c) => { const s = out.find((q) => q.id === c.id); if (s) Object.assign(s, c, { remembered: true, met: true }); });
    return out;
  }
  const nameOf = (s) => (s.met ? `${s.family} ${s.given}` : `${s.gender === 'f' ? 'A girl' : 'A boy'} from ${s.cls}`);

  // ---------------------------------------------------------------- rumors
  const GENERIC = ['someone confessed on the rooftop yesterday — and got turned down', 'the vice principal hides manga in his desk', 'the basketball club is short on players', 'the third-years from 3-B have been picking fights behind the gym', 'there\'s a ghost in the music room after six', 'the cafeteria is dropping the melon bread', 'a first-year fell asleep in the pool changing room', 'the student council president has never smiled. Not once.', 'the kendo captain broke a shinai on a wall', 'someone saw a fox in the park'];
  function seedRumors() {
    const R = []; let n = 0;
    const add = (text, about, heat = 1) => R.push({ id: 'r' + n++, text, about, heat });
    GK.shuffle(GENERIC.slice()).slice(0, 5).forEach((t) => add(t, null));
    const career = GK.store.get('career', []), last = career[career.length - 1];
    if (last) {
      const [a, b] = last.score, me = GK.myLook().name;
      add(`the basketball club ${a > b ? 'beat' : 'lost to'} Ryūmon ${a}-${b}`, 'club', 2);
      if (last.you && last.you.pts >= 6) add(`${me} dropped ${last.you.pts} points in the last game`, 'you', 2);
      (last.memo || []).filter((x) => x.c === 'ANK' && x.a === 'you').slice(0, 1).forEach(() => add(`${me} broke somebody's ankles at the last game. Like, on the floor.`, 'you', 3));
      (last.memo || []).filter((x) => x.c === 'ZON' && x.a === 'you').slice(0, 1).forEach(() => add(`${me}'s eyes went weird during the game. People said it looked like he was in "the Zone"`, 'you', 3));
    }
    add(`there's a transfer student called ${GK.myLook().name} in our year`, 'you', 1);
    return R;
  }
  const RUMOR_OPEN = { gossip: ['Did you hear? ', 'Okay so listen — ', 'You didn\'t hear it from me, but '], delinquent: ['Tch. Apparently ', 'Heard ', ''], shy: ['U-um… I heard ', 'S-someone said '], cheerful: ['Guess what! ', 'Ehh, did you know '], sarcastic: ['Oh great, apparently ', 'Wow. So '], cold: ['', 'They\'re saying '], airhead: ['Ehh? Someone said ', 'Wait, isn\'t it true that '], nerd: ['Statistically unlikely, but ', 'Reportedly, '], sporty: ['Yo! ', 'Hey, '], serious: ['I heard that ', ''], polite: ['Excuse me, but I heard that ', ''], dramatic: ['You will NOT believe this. ', 'Oh my god — '] };
  const REACT = ['No way!', 'Seriously?', 'Ehh?!', 'Hmm.', 'Figures.', 'Who told you that?', 'Lies.', 'I knew it.', 'Wait, what?', '…huh.'];

  // ---------------------------------------------------------------- the school day
  const PERIOD = (t) => t < 8 * 60 + 25 ? 'arrive' : t < 12 * 60 + 20 ? 'class' : t < 13 * 60 + 10 ? 'lunch' : t < 15 * 60 + 20 ? 'class' : t < 17 * 60 ? 'club' : t < 18 * 60 ? 'home' : 'night';
  const PERIOD_NAME = { arrive: 'Morning', class: 'Class', lunch: 'Lunch break', club: 'Club time', home: 'After school', night: 'Night' };
  const clockStr = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function roomOf(name) { return SM.findRoom(name); }
  function classSeats(cls) {
    const fl = cls[0] === '1' ? '1F' : '2F', rm = SM.get(fl).spots.find((s) => s.name === 'Class ' + cls);
    if (!rm) return [];
    return SM.get(fl).obj.filter((o) => o.seat && o.x >= rm.x0 && o.x < rm.x1 && o.y >= rm.y0 && o.y < rm.y1).map((o) => ({ fl, x: o.x + o.w / 2, y: o.y + o.h + 0.35 }));
  }
  // where a student wants to be right now
  function goalFor(s, per) {
    if (per === 'class' || per === 'arrive') { const seats = classSeats(s.cls), seat = seats[s.seatIdx % Math.max(1, seats.length)]; if (seat) return Object.assign({ sit: per === 'class' }, seat); }
    if (per === 'lunch') { const pick = s.lunch || (s.lunch = GK.pick(['Cafeteria', 'Cafeteria', 'Courtyard', 'Courtyard', 'Rooftop', 'Park', 'Pool', 'Bike lot'].concat(s.tone === 'delinquent' ? ['Behind the gym', 'Behind the gym'] : []))); return spotPoint(pick); }
    if (per === 'club' && s.clubSpot) return spotPoint(s.clubSpot);
    return { fl: '1F', x: GK.rand(44, 52), y: 83.4, leave: true };
  }
  function spotPoint(name) { const r = roomOf(name); if (!r) return { fl: '1F', x: 50, y: 55 }; const p = SM.freePoint(r.fl, r.s.x0, r.s.y0, r.s.x1, r.s.y1); return { fl: r.fl, x: p.x, y: p.y, spot: name }; }
  // which stairs to take toward another floor
  function portalToward(fl, to) {
    const ps = SM.PORTALS.filter((p) => p.f === fl);
    if (fl === '1F') return ps[0];
    if (fl === '2F') return to === 'roof' ? ps.find((p) => p.to === 'roof') : ps.find((p) => p.to === '1F');
    return ps[0];
  }

  // ---------------------------------------------------------------- state
  SC.start = function (fromMatch) {
    GK.mode = 'school'; SC.on = true; GK.match = null; GK.paused = false; GK.freeze = false;
    document.querySelector('#game').classList.add('school'); $('#hud').classList.remove('hidden');
    GK.music && GK.music.setMode('world');
    const saved = GK.store.get('school', null);
    if (!SC.students || !fromMatch) {
      SC.students = makeStudents();
      SC.day = saved ? saved.day : 1; SC.t = saved && !fromMatch ? saved.t : 7 * 60 + 40;
      SC.rumors = seedRumors();
      const p = { fl: '1F', x: 48, y: 80, vx: 0, vy: 0, face: -Math.PI / 2, anim: 0, speed: 0, user: true };
      SC.me = p;
      SC.students.forEach((s, i) => { s.seatIdx = Math.floor(i / CLASSES.length); spawn(s); });
    }
    if (fromMatch && SC.me) { SC.me.fl = '1F'; SC.me.x = 78.5; SC.me.y = 38; }
    SC.lastPer = null; SC.pathQ = [];
    buildHud();
  };
  SC.resume = () => SC.start(true);
  SC.stop = function () { SC.on = false; document.querySelector('#game').classList.remove('school'); const hud = $('#schoolHud'); if (hud) hud.remove(); const bl = $('#schoolBubbles'); if (bl) bl.innerHTML = ''; save(); };
  function save() { GK.store.set('school', { day: SC.day, t: SC.t }); }
  function spawn(s) {
    const per = PERIOD(SC.t);
    if (per === 'arrive') { s.fl = '1F'; s.x = GK.rand(42, 54); s.y = GK.rand(64, 83); }
    else { const g = goalFor(s, per); s.fl = g.fl; s.x = g.x; s.y = g.y; }
    s.vx = 0; s.vy = 0; s.face = -Math.PI / 2; s.anim = Math.random() * 4; s.path = null; s.goal = null; s.state = 'idle'; s.idleT = Math.random() * 3; s.gone = false;
  }

  // ---------------------------------------------------------------- the frame
  SC.frame = function (dt) {
    if (!SC.on) return;
    if (!GK.paused && !GK.freeze) update(Math.min(dt, 0.05));
    render();
  };
  function update(dt) {
    // the clock (and your body heals as time passes)
    SC.t += dt * MIN_PER_SEC;
    SC.healT = (SC.healT || 0) + dt * MIN_PER_SEC; if (SC.healT > 10) { SC.healT = 0; if (GK.fight.hp() < 100) GK.fight.heal(1); }
    if (SC.t >= 18 * 60 + 30) { GK.fight.setHp(100); SC.day++; SC.t = 7 * 60 + 40; SC.rumors = SC.rumors.slice(-10).concat(seedRumors().slice(0, 3)); SC.students.forEach(spawn); SC.me.fl = '1F'; SC.me.x = 48; SC.me.y = 80; GK.emit('toast', `Day ${SC.day} — a new morning`); save(); }
    const per = PERIOD(SC.t);
    if (per !== SC.lastPer) { SC.lastPer = per; SC.students.forEach((s) => { s.goal = null; s.path = null; s.lunch = null; s.state = 'walk'; }); if (per !== 'arrive') GK.emit('toast', `${clockStr(SC.t)} — ${PERIOD_NAME[per]}`); }
    moveMe(dt);
    // one path search per frame at most
    const q = SC.students.find((s) => !s.gone && s.state === 'walk' && !s.path && !s.waitPath);
    if (q) planPath(q, per);
    for (const s of SC.students) if (!s.gone) stepStudent(s, dt, per);
    socialize(dt, per);
    if (Math.random() < dt * 0.2) save();
  }
  function planPath(s, per) {
    if (!s.goal) s.goal = goalFor(s, per);
    const g = s.goal;
    if (g.fl !== s.fl) { const pt = portalToward(s.fl, g.fl), cx = (pt.r[0] + pt.r[2]) / 2, cy = (pt.r[1] + pt.r[3]) / 2; s.path = SM.path(s.fl, s.x, s.y, cx, cy) || [{ x: cx, y: cy }]; s.viaPortal = pt; }
    else { s.path = SM.path(s.fl, s.x, s.y, g.x, g.y) || []; s.viaPortal = null; }
    if (!s.path.length) { s.state = 'idle'; s.idleT = GK.rand(2, 5); }
  }
  function stepStudent(s, dt, per) {
    s.bubT = Math.max(0, (s.bubT || 0) - dt);
    s.anim += dt * (s.speed > 0.2 ? 6 : 1.5);
    if (s.state === 'walk' && s.path) {
      const p = s.path[0];
      if (!p) { // arrived
        if (s.viaPortal) { const pt = s.viaPortal; s.fl = pt.to; s.x = pt.at[0]; s.y = pt.at[1]; s.path = null; s.viaPortal = null; return; }
        if (s.goal && s.goal.leave) { s.gone = true; return; }
        s.state = s.goal && s.goal.sit ? 'sit' : 'idle'; s.idleT = GK.rand(3, 9); s.speed = 0; if (s.state === 'sit') s.face = -Math.PI / 2;
        return;
      }
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy), v = (s.tone === 'sporty' ? 1.6 : 1.25) * (per === 'class' ? 1.5 : 1);
      if (d < 0.15) { s.path.shift(); return; }
      s.x += dx / d * v * dt; s.y += dy / d * v * dt; s.face = Math.atan2(dy, dx); s.speed = v;
      return;
    }
    s.speed = 0;
    if (s.state === 'idle' && per !== 'class') { // drift around the spot now and then
      s.idleT -= dt;
      if (s.idleT <= 0 && !s.chat && !s.inTalk) { s.idleT = GK.rand(5, 12); const g = s.goal && s.goal.spot ? spotPoint(s.goal.spot) : null; if (g && g.fl === s.fl && Math.random() < 0.5) { s.goal = g; s.path = SM.path(s.fl, s.x, s.y, g.x, g.y); if (s.path && s.path.length) s.state = 'walk'; } }
    }
    if (s.state === 'recoil') { s.recT -= dt; if (s.recT <= 0) s.state = 'idle'; }
  }
  // idle students near each other bunch up and gossip
  function socialize(dt, per) {
    SC.chatT = (SC.chatT || 0) - dt;
    if (per === 'class' || SC.chatT > 0) return;
    SC.chatT = GK.rand(1.5, 3.5);
    const idle = SC.students.filter((s) => !s.gone && s.state === 'idle' && !s.chat);
    const a = GK.pick(idle); if (!a) return;
    const near = idle.filter((b) => b !== a && b.fl === a.fl && Math.hypot(b.x - a.x, b.y - a.y) < 3.2).slice(0, 3);
    if (!near.length) return;
    const group = [a].concat(near);
    group.forEach((s) => { s.chat = true; s.face = Math.atan2(a.y - s.y, a.x - s.x); });
    a.face = Math.atan2(near[0].y - a.y, near[0].x - a.x);
    // share a rumor: whoever's nosier talks
    const speaker = group.slice().sort((x, y) => y.brain.nosy - x.brain.nosy)[0];
    const pool = SC.rumors.filter((r) => speaker.known.includes(r.id)).concat(Math.random() < 0.5 ? GK.shuffle(SC.rumors.slice()).slice(0, 2) : []);
    const r = pool.sort((x, y) => y.heat - x.heat)[Math.floor(Math.random() * Math.min(2, pool.length))];
    if (r) {
      bubble(speaker, (GK.pick(RUMOR_OPEN[speaker.tone] || ['']) + r.text).replace(/^(.)/, (c) => c.toUpperCase()), 4.5);
      group.forEach((s) => { if (!s.known.includes(r.id)) s.known.push(r.id); });
      r.heat += 0.3;
      setTimeout(() => { const lis = group.find((s) => s !== speaker); if (lis && SC.on) bubble(lis, GK.pick(REACT), 2.2); }, 2300);
    } else bubble(speaker, GK.pick(['So, did you finish the homework?', 'I\'m so hungry.', 'Club practice is gonna kill me.', 'Ugh, math next.', 'Wanna go to the konbini after?']), 3);
    setTimeout(() => group.forEach((s) => (s.chat = false)), 7000);
  }
  function bubble(s, text, secs) { s.bub = text; s.bubT = secs; }
  // something happened in front of people: they react, remember it, and it becomes a rumor
  SC.witness = function (kind, fl, x, y, actors, rumor) {
    let seen = 0;
    for (const s of SC.students) {
      if (s.gone || s.fl !== fl || Math.hypot(s.x - x, s.y - y) > 9 || actors.includes(s)) continue;
      seen++;
      s.memories.push({ day: SC.day, t: clockStr(SC.t), what: rumor || kind });
      if (kind === 'fight') { s.state = 'recoil'; s.recT = 3; bubble(s, Math.random() < 0.4 ? '📱 *recording*' : GK.pick(['Whoa whoa!', 'Somebody stop them!', 'Fight! FIGHT!']), 3); }
      else if (Math.random() < 0.25) bubble(s, GK.pick(['…', 'Huh.', 'Did you see that?', '*whispers*']), 2);
    }
    if (rumor && seen) SC.rumors.push({ id: 'r' + SC.rumors.length + '_' + SC.day, text: rumor, about: 'you', heat: 1 + seen * 0.2 });
  };

  // ---------------------------------------------------------------- you
  function moveMe(dt) {
    const p = SC.me, I = GK.input, kb = I.kb();
    let sx = I.stick.x, sy = I.stick.y, mag = I.stick.mag;
    if (kb.mag) { sx = kb.x; sy = kb.y; mag = I.keys.shift ? 1 : 0.8; }
    const run = mag > 0.92, v = (run ? 4.3 : 2.4) * Math.min(1, mag / 0.8);
    const L = Math.hypot(sx, sy) || 1, tx = mag > 0.1 ? sx / L * v : 0, ty = mag > 0.1 ? sy / L * v : 0;
    p.vx += (tx - p.vx) * Math.min(1, dt * 12); p.vy += (ty - p.vy) * Math.min(1, dt * 12);
    const m = SM.get(p.fl), R = 0.24;
    const free = (x, y) => !SM.solidAt(m, x - R, y) && !SM.solidAt(m, x + R, y) && !SM.solidAt(m, x, y - R * 0.6) && !SM.solidAt(m, x, y + R * 0.3);
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (free(nx, p.y)) p.x = nx; else p.vx = 0;
    if (free(p.x, ny)) p.y = ny; else p.vy = 0;
    p.speed = Math.hypot(p.vx, p.vy); if (p.speed > 0.3) p.face = Math.atan2(p.vy, p.vx);
    p.anim += dt * (p.speed > 0.3 ? 3 + p.speed * 1.6 : 1.5);
    const pt = SM.portalAt(p.fl, p.x, p.y);
    if (pt) { p.fl = pt.to; p.x = pt.at[0]; p.y = pt.at[1]; GK.emit('toast', pt.name); GK.emit('sfx', 'land'); }
    // barging into people while running gets noticed
    if (run) for (const s of SC.students) if (!s.gone && s.fl === p.fl && Math.hypot(s.x - p.x, s.y - p.y) < 0.55 && !(s.bumpT > SC.t)) {
      s.bumpT = SC.t + 5; s.state = 'recoil'; s.recT = 1.2; s.brain.likesYou -= 0.08; s.brain.mood -= 0.1;
      bubble(s, GK.pick(s.tone === 'delinquent' ? ['OI. Watch it.', 'You wanna die?', 'Huh?!'] : s.tone === 'shy' ? ['Eek—!', 's-sorry…!'] : ['Hey! Watch it!', 'Ow!', 'Don\'t run in the halls!']), 2.2);
      GK.emit('sfx', 'bump'); GK.emit('shake', 2);
      const inside = p.fl !== '1F' || (p.x > SM.B.x0 && p.x < SM.B.x1 && p.y > SM.B.y0 && p.y < SM.B.y1);
      SC.witness('bump', p.fl, p.x, p.y, [s], inside ? `${GK.myLook().name} was sprinting through the halls and slammed into ${s.met ? s.given : 'someone from ' + s.cls}` : null);
    }
    // what's near: someone to talk to, the gym's court
    SC.near = SC.students.filter((s) => !s.gone && s.fl === p.fl && Math.hypot(s.x - p.x, s.y - p.y) < 1.7).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0] || null;
    SC.spot = SM.spotAt(p.fl, p.x, p.y);
  }

  // ---------------------------------------------------------------- talking to a student (the Mirehollow chat)
  const OPEN = {
    cheerful: ['Oh, hi! You\'re the transfer student, right?', 'Heyyy! What\'s up?'], shy: ['…a-ah. Hello.', '…'], sarcastic: ['Oh look, a visitor.', 'Can I help you?'], serious: ['Yes? I\'m busy.', 'Do you need something?'],
    gossip: ['Oh! You\'re the one everyone\'s talking about!', 'Hey hey, come here — did you hear?'], delinquent: ['Hah? What do YOU want.', 'Tch. Got a problem?'], airhead: ['Ehh? Have we met?', 'Hiii~ wait, who are you again?'], nerd: ['Ah— hello. Statistically, you\'re the fifth person to talk to me this week.', 'Mm? Oh. Hi.'],
    sporty: ['Yo! You look like you work out.', 'Hey! Wanna race later?'], cold: ['…what.', '…'], polite: ['Good day. How can I help you?', 'Ah, hello. Nice to meet you.'], dramatic: ['Oh my god, finally someone interesting!', 'Wait — are you here to talk to ME?'],
  };
  // a low reputation (the outsider) colours how the less friendly ones greet you
  const COLD_OPEN = { delinquent: ['Hah? The foreigner wants something?', 'Tch. Go bother someone else, gaijin.'], cold: ['…the transfer student. What.', '…'], sarcastic: ['Oh, the famous foreigner. Lucky me.', 'Do you even understand what I\'m saying?'], gossip: ['Oh! It\'s YOU. People say a lot of things about you, you know.', 'Ehh, the foreigner! Is it true that—'], serious: ['If you need help with the rules here, ask a teacher.', 'Yes?'] };
  const REPLY = {
    cheerful: ['Hahaha, you\'re funny!', 'Really? That\'s awesome!', 'Hmm, I dunno, but sounds fun!'], shy: ['…mm.', 'I-I don\'t know…', '*looks away*'], sarcastic: ['Wow. Riveting.', 'Sure, if you say so.', 'Fascinating, really.'], serious: ['I see.', 'That\'s not important right now.', 'Hm. Fine.'],
    gossip: ['Ooh, and then? And then?', 'Wait till I tell everyone!', 'You know what I heard though…'], delinquent: ['Don\'t get cocky.', 'Heh. You\'ve got guts, I\'ll give you that.', 'Get lost.'], airhead: ['Ehh?', 'Waaait, what?', 'I forgot what we were talking about.'], nerd: ['Technically that\'s incorrect.', 'Interesting hypothesis.', 'Mm, I\'d need more data.'],
    sporty: ['Let\'s go!', 'Haha, nice!', 'You should join a club, seriously.'], cold: ['…', 'Hn.', 'Don\'t care.'], polite: ['I see, thank you.', 'That\'s very kind of you.', 'Is that so? How interesting.'], dramatic: ['NO WAY.', 'This is the best day of my life.', 'You\'re breaking my heart!'],
  };
  const persona = (s) => `${s.family} ${s.given}, a ${s.gender === 'f' ? 'girl' : 'boy'} in class ${s.cls} (${s.club} club); ${GK.llm.looks({ look: s.look, r: { height: s.look.h } })}. Tone: ${s.tone}. Mood ${s.brain.mood.toFixed(1)}; how much they like the player ${s.brain.likesYou.toFixed(2)} (−1 hate … 1 love).${s.bio ? ' Who they are: ' + s.bio : ''}${s.toward ? ' Toward the player: ' + s.toward : ''}${s.hurt ? ' They were in a fight today and are hurt.' : ''}`;
  const power = (s) => GK.clamp((s.tone === 'delinquent' ? 3 : s.tone === 'sporty' ? 2.5 : 1.6) + (s.club === 'kendo' ? 1 : 0) + (s.gender === 'm' ? 0.3 : 0) + (s.brain.brave - 0.5), 1, 5);
  SC.member = (s) => { const pi = GK.pinfo(s.id); return { id: s.id, name: s.met ? `${s.family} ${s.given}` : '???', look: s.look, outfit: s.look.outfit, portrait: pi.portrait || s.portrait, pScale: pi.pScale, pX: pi.pX, pY: pi.pY, sub: `${s.cls} · ${s.club} · ${s.tone}${s.remembered ? ' · ★' : ''}`, col: s.remembered ? '#e8b830' : '#7a8aa8' }; };
  SC.clockText = () => `${clockStr(SC.t)} (${PERIOD_NAME[PERIOD(SC.t)]}), day ${SC.day}, ${SC.spot || 'the school'}`;
  SC.talkTo = function (s) {
    if (!s || GK.chat.active) return;
    // whoever they're hanging out with comes along (a little group, like Mirehollow)
    const group = [s].concat(SC.students.filter((o) => o !== s && !o.gone && o.chat && o.fl === s.fl && Math.hypot(o.x - s.x, o.y - s.y) < 2.8).slice(0, 2));
    const firsts = group.filter((g) => !g.met);
    group.forEach((g) => { g.met = true; g.state = 'idle'; g.chat = true; g.inTalk = true; g.face = Math.atan2(SC.me.y - g.y, SC.me.x - g.x); g.talk = g.talk || []; });
    const rep = GK.rep.score(), cold = GK.settings.story !== false && rep < -15;
    const greet = (g, first) => first ? GK.pick((cold && COLD_OPEN[g.tone]) || OPEN[g.tone]) + (g.tone === 'shy' || g.tone === 'cold' ? '' : ` I'm ${g.family} ${g.given}, ${g.cls}.`) : GK.pick(['Oh, you again.', 'Hey.', '…yeah?', 'What\'s up?']);
    const opener = [{ who: s.id, say: greet(s, firsts.includes(s)) }];
    if (group.length > 1 && Math.random() < 0.6) opener.push({ who: group[1].id, say: greet(group[1], firsts.includes(group[1])) });
    const known = SC.rumors.filter((r) => group.some((g) => g.known.includes(r.id))).slice(-4).map((r) => r.text);
    const quick = [{ label: '★ Remember', cls: 'gold', fn: (c) => remember(pickWho(group), c) }, { label: '📱 Swap numbers', fn: (c) => swapNumbers(pickWho(group), c) }, { label: 'Leave', cls: 'alt', fn: (c) => c.close() }];
    GK.chat.open({
      members: group.map(SC.member), title: SC.spot || 'School', where: `${SC.spot}, ${clockStr(SC.t)}`, listen: true, opener, quick,
      placeholder: group.length > 1 ? 'Talk to them… (tap a portrait to pick one)' : 'Say something… *actions* in asterisks',
      onClose: () => { group.forEach((g) => { g.chat = false; g.inTalk = false; }); saveCast(); },
      onSend: async (text, to, ctl) => turn(group, text, to, ctl, known),
    });
    if (firsts.length) SC.witness('talk', SC.me.fl, SC.me.x, SC.me.y, group, Math.random() < 0.5 ? `${GK.myLook().name} was talking with ${s.family} ${s.given} from ${s.cls}` : null);
  };
  const pickWho = (group) => group.find((g) => g.id === GK.chat.to) || group[0];
  async function turn(group, text, to, ctl, known) {
    const c = ctl.c, pn = GK.llm.playerName(), F = GK.fight;
    const target = group.find((g) => g.id === to) || group[0];
    group.forEach((g) => { if (text) g.talk.push({ who: 'Player', text }); });
    // a fight: an *attack* in your actions starts one (or it's your move inside one)
    let combat = null;
    if (text && F.isAttack(text) && !F.inFight(c)) startFight(group, [target], c, 'player');
    if (F.inFight(c)) combat = F.playerMove(c, text, to);
    const nice = /thank|cool|nice|cute|awesome|great|friend|sorry|please/i.test(text), rude = /shut up|stupid|idiot|ugly|loser|die|hate|fuck|bitch/i.test(text);
    target.brain.likesYou += nice ? 0.06 : rude ? -0.15 : text ? 0.01 : 0; target.brain.mood += rude ? -0.15 : 0.02;
    const situation = `At school: ${SC.clockText()}. The player is ${pn}, a transfer student on the basketball team.${known.length ? ' Rumors going around: ' + known.join('; ') + '.' : ''}${group.some((g) => g.memories.length) ? ' Things they saw recently: ' + group.flatMap((g) => g.memories.slice(-2).map((m) => m.what)).join('; ') + '.' : ''}${combat ? '\nCOMBAT (this turn): ' + combat : F.inFight(c) ? '\nThere is a fight going on right now.' : ''}`;
    if (GK.llm.on('aiStudents')) {
      const r = await GK.llm.group({
        members: group.map((g) => ({ id: g.id, name: `${g.family} ${g.given}`, persona: persona(g) })), setting: situation,
        context: group.map((g) => g.talk.length > 1 ? `Earlier between ${g.given} and the player: ` + g.talk.slice(-6).map((h0) => h0.who + ': ' + h0.text).join(' / ') : '').filter(Boolean).join('\n'),
        history: c.lines.slice(-12).map((l) => ({ who: l.who === 'player' ? pn : l.who === 'narrator' ? 'Narrator' : (group.find((g) => g.id === l.who) || {}).given || l.who, text: l.text })), text, to, maxWords: 32,
        extra: 'If the player is violent or deeply insulting, people react for real (fear, anger, fighting back). Someone may start a fight themselves if it fits who they are.',
        keys: ', "rep": number from -3 to 3 (how this changes the player\'s reputation at school; usually 0), "likes": {"id": number from -0.3 to 0.3}, "attack": id of someone who attacks the player now, or null, "leave": [ids who walk off]',
      });
      if (r) {
        const d = r.data || {};
        if (d.rep) GK.rep.add(GK.clamp(+d.rep || 0, -3, 3), d.rep > 0 ? 'people liked how you handled yourself' : 'people didn\'t like that', d.rep > 0 ? 'decent' : 'rude');
        for (const id in d.likes || {}) { const g = group.find((x) => x.id === id); if (g) g.brain.likesYou = GK.clamp(g.brain.likesYou + GK.clamp(+d.likes[id] || 0, -0.3, 0.3), -1, 1); }
        r.lines.forEach((l) => { const g = group.find((x) => x.id === l.who); if (g) g.talk.push({ who: g.given, text: l.say }); });
        const atk = d.attack && group.find((g) => g.id === d.attack);
        if (atk && !F.inFight(c)) startFight(group, [atk], c, 'npc');
        (d.leave || []).forEach((id) => { if (group.some((g) => g.id === id) && c.members.length > 1) setTimeout(() => ctl.removeMember(id, 'walks off'), 1200); });
        return { lines: r.lines, after: () => afterTurn(c) };
      }
    }
    // offline
    let say;
    if (F.inFight(c)) say = GK.pick(['Gah—!', 'You\'ll pay for that!', 'Stop it!', '*staggers*', 'Is that all?']);
    else if (rude) say = GK.pick(target.tone === 'delinquent' ? ['Say that again. I dare you.', 'You want a fight?'] : ['…wow. Okay.', 'Rude.', 'Excuse me?!']);
    else if (!text) say = Math.random() < 0.5 ? null : GK.pick(['…', 'So…', 'Anyway.', 'Did you need something?']);
    else if (/rumou?r|heard|gossip/i.test(text) && known.length) say = `${GK.pick(RUMOR_OPEN[target.tone] || [''])}${GK.pick(known)}.`;
    else if (/name/i.test(text)) say = `It's ${target.family}. ${target.family} ${target.given}.`;
    else if (/club/i.test(text)) say = `I'm in the ${target.club} club.`;
    else if (/basket|game|match/i.test(text)) say = GK.pick(['The basketball club? I heard they\'re desperate for players.', 'I don\'t really watch basketball.', 'You play? Huh.']);
    else say = GK.pick(REPLY[target.tone]);
    if (rude && target.tone === 'delinquent' && Math.random() < 0.35 && !F.inFight(c)) { startFight(group, [target], c, 'npc'); say = 'That\'s it.'; }
    if (rude) GK.rep.add(-1, 'mouthed off at ' + target.given, 'rude');
    if (say) target.talk.push({ who: target.given, text: say });
    return { lines: say ? [{ who: target.id, say }] : [], after: () => afterTurn(c) };
  }
  function afterTurn(c) { if (GK.fight.inFight(c)) GK.fight.afterTurn(c); }
  function startFight(group, foes, c, starter) {
    const F = GK.fight;
    // friends of a delinquent jump in
    const all = foes.concat(group.filter((g) => !foes.includes(g) && g.tone === 'delinquent' && foes.some((f) => f.tone === 'delinquent')));
    F.begin(c, all.map((g) => ({ id: g.id, name: `${g.family} ${g.given}`, power: power(g) })), {
      starter,
      onEnd: (how) => {
        const me = GK.myLook().name, names = all.map((g) => g.given).join(' and ');
        all.forEach((g) => { g.brain.likesYou = GK.clamp(g.brain.likesYou - (how === 'win' ? 0.4 : 0.2), -1, 1); g.memories.push({ day: SC.day, t: clockStr(SC.t), what: `${how === 'win' ? 'Got beaten up by' : how === 'lose' ? 'Beat up' : 'Fought'} ${me}` }); if (how === 'win') g.hurt = true; });
        SC.witness('fight', SC.me.fl, SC.me.x, SC.me.y, all, how === 'win' ? `${me} beat up ${names} at ${SC.spot}` : how === 'lose' ? `${names} beat up ${me} at ${SC.spot}` : how === 'fled' ? `${me} ran away from a fight with ${names}` : `${me} got into a fight with ${names}`);
        if (starter === 'player') GK.rep.add(-3, 'started a fight', 'violent'); else if (how === 'win') GK.rep.add(1, 'stood up for yourself', 'tough');
        if (how === 'lose') knockedOut(names);
      },
    });
  }
  function knockedOut(names) {
    setTimeout(() => {
      GK.chat.close(); GK.rep.add(-2, 'got beaten up', 'weak');
      const fade = $('#fadeBlack') || $('#game').appendChild(h('<div id="fadeBlack"></div>'));
      fade.classList.add('on');
      setTimeout(() => {
        const r = roomOf('Nurse\'s office'); if (r) { const pt = SM.freePoint(r.fl, r.s.x0, r.s.y0, r.s.x1, r.s.y1); SC.me.fl = r.fl; SC.me.x = pt.x; SC.me.y = pt.y; }
        SC.t = Math.min(18 * 60, SC.t + 45); GK.fight.setHp(55); fade.classList.remove('on');
        GK.emit('toast', `Knocked out by ${names}. You wake up in the nurse's office — 45 minutes later.`, 4);
      }, 1400);
    }, 1600);
  }
  async function swapNumbers(s, ctl) {
    if (!s) return;
    if (GK.phone.numbers()[s.id]) { GK.chat.narrate(`You already have ${s.given}'s number.`); return; }
    if (s.brain.likesYou < -0.1 || (s.tone === 'cold' && s.brain.likesYou < 0.1)) { await ctl.say(s.id, GK.pick(['No.', 'Why would I give YOU my number?', '…no thanks.'])); return; }
    if (!s.remembered) await remember(s, ctl, true);
    GK.phone.giveNumber(s.id); saveCast();
    await ctl.say(s.id, GK.pick(['Sure, here.', 'Okay! Text me sometime.', '…fine. Don\'t spam me.', 'Ooh, okay!']));
    GK.chat.narrate(`📱 ${s.family} ${s.given} is in your contacts now.`);
  }
  // REMEMBER: they become an official character, with a sheet the AI writes from what happened
  async function remember(s, ctl, quiet) {
    if (!s || s.remembered) { if (s && !quiet) GK.chat.narrate(`${s.given} is already in your journal.`); return; }
    ctl.thinking([s.id], true);
    let sheet = null;
    if (GK.llm.on('aiRemember')) {
      const sys = `${GK.llm.world}\nWrite a short character sheet for a background student the player just decided to remember, based on their tone, their conversation with the player, rumors they heard and things they witnessed. Invent concrete, grounded details (a want, a flaw, a habit). Reply JSON {"bio": 2-3 sentences, "traits": [3 words], "likes": [2], "dislikes": [2], "quirk": short, "toward_player": one sentence}.`;
      sheet = await GK.llm.json(sys, `${persona(s)}\nConversation: ${(s.talk || []).map((h0) => h0.who + ': ' + h0.text).join(' / ')}\nWitnessed: ${s.memories.map((m) => m.what).join('; ') || 'nothing yet'}`, { maxTokens: 360 });
    }
    if (!sheet) {
      const T = { cheerful: ['upbeat', 'loud', 'loyal'], shy: ['quiet', 'observant', 'kind'], sarcastic: ['dry', 'sharp', 'secretly soft'], serious: ['strict', 'focused', 'fair'], gossip: ['nosy', 'social', 'dramatic'], delinquent: ['proud', 'blunt', 'protective'], airhead: ['dreamy', 'forgetful', 'warm'], nerd: ['precise', 'curious', 'awkward'], sporty: ['energetic', 'competitive', 'simple'], cold: ['distant', 'calm', 'hard to read'], polite: ['proper', 'careful', 'patient'], dramatic: ['theatrical', 'emotional', 'bold'] }[s.tone];
      sheet = { bio: `${s.given} is in ${s.cls} and the ${s.club} club. ${s.tone === 'delinquent' ? 'Hangs around behind the gym more than in class.' : s.tone === 'gossip' ? 'Knows every rumor in the school before it happens.' : s.tone === 'shy' ? 'Rarely talks first, but notices everything.' : 'Just another student — or so it seems.'}`, traits: T, likes: [s.club, GK.pick(['melon bread', 'rainy days', 'manga', 'karaoke', 'cats', 'the rooftop'])], dislikes: [GK.pick(['math', 'mornings', 'loud people', 'the vice principal', 'PE'])], quirk: GK.pick(['hums when nervous', 'always has snacks', 'never takes off their headphones', 'doodles on everything']), toward_player: s.brain.likesYou > 0.05 ? 'Thinks you\'re alright.' : s.brain.likesYou < -0.05 ? 'Is not a fan of you.' : 'Hasn\'t decided about you yet.' };
    }
    ctl.thinking([s.id], false);
    Object.assign(s, { remembered: true, bio: sheet.bio, traits: sheet.traits || [], likes: sheet.likes || [], dislikes: sheet.dislikes || [], quirk: sheet.quirk || '', toward: sheet.toward_player || '', firstMet: s.firstMet || `Day ${SC.day}` });
    saveCast();
    GK.chat.setSub(s.id, `${s.cls} · ${s.club} · ${s.tone} · ★`);
    if (!quiet) GK.chat.narrate(`★ ${s.family} ${s.given} is in your journal now — they'll remember this too.`);
    GK.emit('toast', `★ ${s.family} ${s.given} added to your journal`);
  }
  function saveCast() {
    const keep = ['id', 'given', 'family', 'gender', 'cls', 'tone', 'club', 'clubSpot', 'look', 'brain', 'known', 'memories', 'bio', 'traits', 'likes', 'dislikes', 'quirk', 'toward', 'firstMet', 'talk', 'portrait', 'lastSeen'];
    const cast = SC.students.filter((s) => s.remembered).map((s) => { const o = {}; keep.forEach((k) => (o[k] = s[k])); o.lastSeen = s.gone ? 'went home' : SM.spotAt(s.fl, s.x, s.y); o.memories = (s.memories || []).slice(-20); o.talk = (s.talk || []).slice(-20); return o; });
    GK.store.set('cast', cast);
  }
  SC.journal = function () {
    GK.paused = true; saveCast();
    const cast = SC.students.filter((s) => s.remembered);
    const img = (s) => { const pr = GK.chat.portrait(SC.member(s)); return `<img class="${pr.art ? 'art' : 'pixel'}" src="${pr.src}">`; };
    const card = GK.hud.modal(`<h2>Journal</h2><p class="muted">People you've chosen to remember. They keep their memories between sessions. Reputation: <b>${Math.round(GK.rep.score())}</b> (${esc(GK.rep.tier(GK.rep.score()))})</p><div class="jlist">${cast.map((s) => `<button class="jrow" data-id="${s.id}">${img(s)}<span><b>${esc(s.family + ' ' + s.given)}</b>${GK.phone.numbers()[s.id] ? ' 📱' : ''}<small>${s.cls} · ${s.club} · ${s.tone}</small></span></button>`).join('') || '<p class="muted">Nobody yet — talk to someone and press Remember.</p>'}</div><div class="row end"><button class="btn ghost" id="jLog">📜 Chat log</button><button class="btn" data-back id="jOk">Close</button></div>`, 'wide');
    card.querySelectorAll('.jrow').forEach((b) => (b.onclick = () => profile(cast.find((s) => s.id === b.dataset.id))));
    card.querySelector('#jLog').onclick = () => GK.chat.openLog(true);
    card.querySelector('#jOk').onclick = () => { GK.hud.close(); GK.paused = false; };
  };
  function profile(s) {
    // an old picture (saved before 0.5) moves into the new portrait store
    if (s.portrait && !GK.portraits[s.id]) { GK.portraits[s.id] = s.portrait; GK.idb.set('portrait_' + s.id, s.portrait); }
    GK.info.open({ id: s.id, name: `${s.family} ${s.given}`, sub: `${s.cls} · ${s.club} club · ${s.tone} · met ${s.firstMet || ''}`, look: s.look, outfit: s.look.outfit,
      bio: `<p>${esc(s.bio || '')}</p><p class="small"><b>Traits</b> ${esc((s.traits || []).join(', '))} · <b>Likes</b> ${esc((s.likes || []).join(', '))} · <b>Dislikes</b> ${esc((s.dislikes || []).join(', '))}${s.quirk ? ' · <b>Quirk</b> ' + esc(s.quirk) : ''}</p><p class="small"><b>Toward you</b> ${esc(s.toward || '')} <span class="muted">(${s.brain.likesYou >= 0 ? '+' : ''}${s.brain.likesYou.toFixed(2)})</span></p>`,
      extra: `<h3>Memories</h3><div class="log">${(s.memories || []).slice(-10).reverse().map((m) => `<div><i>Day ${m.day} ${m.t}</i> ${esc(m.what)}</div>`).join('') || '<p class="muted">Nothing yet.</p>'}</div><div class="row"><button class="btn ghost" id="pForget">Forget</button></div>`,
      back: SC.journal });
    const fb = document.querySelector('#pForget'); if (fb) fb.onclick = () => { s.remembered = false; saveCast(); SC.journal(); };
  }

  // ---------------------------------------------------------------- the HUD
  function buildHud() {
    let hud = $('#schoolHud'); if (hud) hud.remove();
    hud = h(`<div id="schoolHud"><div class="shTop"><div class="shClock"><b id="shTime"></b><small id="shDay"></small></div><div class="shSpot" id="shSpot"></div><button class="mini" id="shMenu">MENU</button></div>
      <div class="shBtns"><button class="act big" id="shTalk"><b>TALK</b></button><button class="act" id="shPlay"><b>PLAY</b></button><button class="act sm" id="shJournal"><b>JOURNAL</b></button><button class="act sm" id="shPhone"><b>📱</b><em class="phBadge"></em></button></div><div id="shWho"></div><div id="shHp"></div></div>`);
    $('#game').appendChild(hud);
    if (!$('#schoolBubbles')) $('#game').appendChild(h('<div id="schoolBubbles"></div>'));
    hud.querySelector('#shTalk').onclick = () => SC.talkTo(SC.near);
    hud.querySelector('#shJournal').onclick = () => SC.journal();
    hud.querySelector('#shPhone').onclick = () => GK.phone.open();
    GK.phone.updateBadge();
    hud.querySelector('#shPlay').onclick = () => { const ST = GK.settings; SC.stop(); GK.mode = 'school-match'; GK.start({ mode: ST.mode, minutes: ST.minutes, difficulty: ST.difficulty }); };
    hud.querySelector('#shMenu').onclick = () => { GK.paused = true; const card = GK.hud.modal(`<h2>School</h2><div class="col"><button class="btn" id="smRes">Resume</button><button class="btn ghost" id="smChar">Your character</button><button class="btn ghost" id="smLog">📜 Chat log</button><button class="btn ghost" id="smMus">Music</button><button class="btn ghost" id="smSave">💾 Save & backup</button><button class="btn ghost" id="smAI">AI settings</button><button class="btn ghost" id="smQuit">Back to the title</button></div>`); card.querySelector('#smRes').onclick = () => { GK.hud.close(); GK.paused = false; }; card.querySelector('#smChar').onclick = () => GK.hud.customize(() => { GK.hud.close(); GK.paused = false; SC.me.look = null; }); card.querySelector('#smAI').onclick = () => GK.hud.aiSettings(() => { GK.hud.close(); GK.paused = false; }); card.querySelector('#smLog').onclick = () => GK.chat.openLog(true); card.querySelector('#smMus').onclick = () => GK.hud.music(() => { GK.hud.close(); GK.paused = false; }); card.querySelector('#smSave').onclick = () => GK.hud.saves(() => { GK.hud.close(); GK.paused = false; }); card.querySelector('#smQuit').onclick = () => { GK.hud.close(); GK.paused = false; SC.stop(); GK.hud.title(); }; };
  }
  function hudFrame() {
    const t = $('#shTime'); if (!t) return;
    t.textContent = clockStr(SC.t); $('#shDay').textContent = `Day ${SC.day} · ${PERIOD_NAME[PERIOD(SC.t)]}`; $('#shSpot').textContent = SC.spot || '';
    $('#shTalk').classList.toggle('off', !SC.near);
    $('#shWho').textContent = SC.near ? `${nameOf(SC.near)} · ${SC.near.tone}` : '';
    const hp = GK.fight.hp(); $('#shHp').textContent = hp < 100 ? `❤️ ${hp}` : '';
    $('#shPlay').style.display = /Gym/.test(SC.spot || '') ? '' : 'none';
  }

  // ---------------------------------------------------------------- rendering
  function myLook() {
    const L = GK.myLook();
    return { skin: L.skin, hair: L.hair, hairStyle: L.hairStyle, eye: L.eye, glasses: L.glasses, band: L.band, outfit: L.gender === 'f' ? 'sailor' : 'gakuran', h: L.h || 178, bulk: GK.bulkOf(GK.fixRadar(GK.settings.radar).physical) };
  }
  function viewOf(face) { const c = Math.cos(face), s = Math.sin(face); if (Math.abs(c) > 0.72) return { view: 'side', flip: c > 0 }; return { view: s > 0 ? 'front' : 'back', flip: false }; }
  function render() {
    const scr = GK.render.screen(); const x = scr.ctx, BW = scr.w, BH = scr.h;
    scr.cv.style.transform = '';
    const p = SC.me, m = SM.get(p.fl);
    const cx = GK.clamp(p.x * PS - BW / 2, -40, SM.W * PS - BW + 40), cy = GK.clamp(p.y * PS - BH * 0.45, -60, SM.H * PS - BH * 0.6);
    const sh = GK.match ? 0 : 0;
    x.fillStyle = p.fl === 'roof' ? '#6a8ab8' : '#1a1c22'; x.fillRect(0, 0, BW, BH);
    x.drawImage(m.img, Math.round(cx), Math.round(cy), BW, BH, 0, 0, BW, BH);
    // people & trees, sorted by depth
    const items = [];
    for (const s of SC.students) if (!s.gone && s.fl === p.fl && Math.abs(s.x * PS - cx - BW / 2) < BW / 2 + 40 && Math.abs(s.y * PS - cy - BH / 2) < BH / 2 + 60) items.push({ y: s.y, s });
    items.push({ y: p.y, s: p, me: true });
    for (const o of m.obj) if (o.type === 'tree' && Math.abs(o.x * PS - cx - BW / 2) < BW / 2 + 40 && Math.abs(o.y * PS - cy - BH / 2) < BH / 2 + 60) items.push({ y: o.y + 0.9, tree: o });
    items.sort((a, b) => a.y - b.y);
    const bub = [];
    for (const it of items) {
      if (it.tree) { SM.drawTree(x, it.tree, Math.round(it.tree.x * PS - cx), Math.round(it.tree.y * PS - cy)); continue; }
      const s = it.s, look = it.me ? (p.look || (p.look = myLook(), S.lookKey(p.look), p.look)) : s.look;
      if (!s._cv) s._cv = S.mk(S.CW, S.CH)[0];
      const vw = viewOf(s.face), pose = s.speed > 0.3 ? 'run' : 'idle';
      const rig = S.compose(s._cv, look, { view: vw.view, pose, t: performance.now() / 1000 + (s.x || 0), phase: s.anim * Math.PI / 2.4, stride: GK.clamp(s.speed / 3, 0, 1) });
      const X = Math.round(s.x * PS - cx), Y = Math.round(s.y * PS - cy);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(X, Y, 6, 2.4, 0, 0, Math.PI * 2); x.fill();
      x.save(); x.translate(X, Y); if (vw.flip) x.scale(-1, 1); x.drawImage(s._cv, -S.FX, -S.FY); x.restore();
      if (it.me) { x.fillStyle = '#ffd84a'; x.fillRect(X - 2, Y + rig.top - 4, 5, 1); x.fillRect(X - 1, Y + rig.top - 3, 3, 1); x.fillRect(X, Y + rig.top - 2, 1, 1); }
      else if (s === SC.near) { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.ellipse(X + 0.5, Y + 0.5, 8, 3.4, 0, 0, Math.PI * 2); x.stroke(); }
      if (!it.me && s.remembered) { x.fillStyle = '#ffd84a'; x.fillRect(X - 1, Y + rig.top - 4, 3, 3); }
      if (!it.me && s.bub && s.bubT > 0) bub.push({ s, X, Y: Y + rig.top - 6 });
    }
    // light: late afternoon goes orange, evening goes dark
    const t = SC.t;
    if (t > 16 * 60 + 30) { const k = GK.clamp((t - 16.5 * 60) / 90, 0, 1); x.fillStyle = `rgba(${Math.round(255 - k * 200)},${Math.round(120 - k * 90)},${Math.round(40 + k * 60)},${0.12 + k * 0.28})`; x.fillRect(0, 0, BW, BH); }
    // DOM speech bubbles
    const layer = $('#schoolBubbles'); if (layer) {
      const kx = GK.render.sx, ky = GK.render.sy;
      layer.innerHTML = bub.slice(0, 8).map((b) => `<div class="sbub ${b.s.tone}" style="transform:translate(${Math.round(b.X * kx)}px,${Math.round(b.Y * ky)}px) translate(-50%,-100%)">${esc(b.s.bub)}</div>`).join('');
    }
    hudFrame();
  }
})(window.GK);
