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
    GK.music && GK.music.stop();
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
    // the clock
    SC.t += dt * MIN_PER_SEC;
    if (SC.t >= 18 * 60 + 30) { SC.day++; SC.t = 7 * 60 + 40; SC.rumors = SC.rumors.slice(-10).concat(seedRumors().slice(0, 3)); SC.students.forEach(spawn); SC.me.fl = '1F'; SC.me.x = 48; SC.me.y = 80; GK.emit('toast', `Day ${SC.day} — a new morning`); save(); }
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
      if (s.idleT <= 0 && !s.chat) { s.idleT = GK.rand(5, 12); const g = s.goal && s.goal.spot ? spotPoint(s.goal.spot) : null; if (g && g.fl === s.fl && Math.random() < 0.5) { s.goal = g; s.path = SM.path(s.fl, s.x, s.y, g.x, g.y); if (s.path && s.path.length) s.state = 'walk'; } }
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

  // ---------------------------------------------------------------- talking to a student
  const OPEN = {
    cheerful: ['Oh, hi! You\'re the transfer student, right?', 'Heyyy! What\'s up?'], shy: ['…a-ah. Hello.', '…'], sarcastic: ['Oh look, a visitor.', 'Can I help you?'], serious: ['Yes? I\'m busy.', 'Do you need something?'],
    gossip: ['Oh! You\'re the one everyone\'s talking about!', 'Hey hey, come here — did you hear?'], delinquent: ['Hah? What do YOU want.', 'Tch. Got a problem?'], airhead: ['Ehh? Have we met?', 'Hiii~ wait, who are you again?'], nerd: ['Ah— hello. Statistically, you\'re the fifth person to talk to me this week.', 'Mm? Oh. Hi.'],
    sporty: ['Yo! You look like you work out.', 'Hey! Wanna race later?'], cold: ['…what.', '…'], polite: ['Good day. How can I help you?', 'Ah, hello. Nice to meet you.'], dramatic: ['Oh my god, finally someone interesting!', 'Wait — are you here to talk to ME?'],
  };
  const REPLY = {
    cheerful: ['Hahaha, you\'re funny!', 'Really? That\'s awesome!', 'Hmm, I dunno, but sounds fun!'], shy: ['…mm.', 'I-I don\'t know…', '*looks away*'], sarcastic: ['Wow. Riveting.', 'Sure, if you say so.', 'Fascinating, really.'], serious: ['I see.', 'That\'s not important right now.', 'Hm. Fine.'],
    gossip: ['Ooh, and then? And then?', 'Wait till I tell everyone!', 'You know what I heard though…'], delinquent: ['Don\'t get cocky.', 'Heh. You\'ve got guts, I\'ll give you that.', 'Get lost.'], airhead: ['Ehh?', 'Waaait, what?', 'I forgot what we were talking about.'], nerd: ['Technically that\'s incorrect.', 'Interesting hypothesis.', 'Mm, I\'d need more data.'],
    sporty: ['Let\'s go!', 'Haha, nice!', 'You should join a club, seriously.'], cold: ['…', 'Hn.', 'Don\'t care.'], polite: ['I see, thank you.', 'That\'s very kind of you.', 'Is that so? How interesting.'], dramatic: ['NO WAY.', 'This is the best day of my life.', 'You\'re breaking my heart!'],
  };
  const persona = (s) => `${s.family} ${s.given}, a ${s.gender === 'f' ? 'girl' : 'boy'} in class ${s.cls} (${s.club} club). Tone: ${s.tone}. Mood ${s.brain.mood.toFixed(1)}, how much they like the player ${s.brain.likesYou.toFixed(1)}.${s.bio ? ' Who they are: ' + s.bio : ''}`;
  SC.talkTo = function (s) {
    if (!s) return;
    const first = !s.met; s.met = true; s.state = 'idle'; s.chat = true;
    s.face = Math.atan2(SC.me.y - s.y, SC.me.x - s.x);
    const hist = (s.talk || (s.talk = [])).slice(-6);
    const opening = first ? GK.pick(OPEN[s.tone]) + (s.tone === 'shy' || s.tone === 'cold' ? '' : ` I'm ${s.family} ${s.given}, ${s.cls}.`) : GK.pick(['Oh, you again.', 'Hey.', '…yeah?', 'What\'s up?']);
    const known = SC.rumors.filter((r) => s.known.includes(r.id)).slice(-3).map((r) => r.text);
    const situation = `At school, ${SC.spot}, ${clockStr(SC.t)} (${PERIOD_NAME[PERIOD(SC.t)]}), day ${SC.day}. The player is ${GK.myLook().name}, a transfer student on the basketball team. ${known.length ? 'Rumors you\'ve heard: ' + known.join('; ') + '.' : ''} ${s.memories.length ? 'Things you saw recently: ' + s.memories.slice(-3).map((m) => m.what).join('; ') + '.' : ''} ${hist.length ? 'Earlier with the player: ' + hist.map((h) => h.who + ': ' + h.text).join(' / ') : 'You have never talked before.'}`;
    s.talk.push({ who: s.given, text: opening });
    const ctl = GK.talk.show({
      name: s.met ? `${s.family} ${s.given}` : '???', sub: `${s.cls} · ${s.club} club · ${s.tone}${s.remembered ? ' · ★' : ''}`, look: s.look, d: s,
      lines: [{ who: 'them', text: opening }],
      onSend: async (text) => {
        s.talk.push({ who: 'Player', text });
        const nice = /thank|cool|nice|cute|awesome|great|friend|sorry/i.test(text), rude = /shut up|stupid|idiot|ugly|loser|die|hate/i.test(text);
        s.brain.likesYou += nice ? 0.08 : rude ? -0.15 : 0.02; s.brain.mood += rude ? -0.15 : 0.03;
        if (GK.llm.on('aiStudents')) { const r = await GK.llm.say({ who: `${s.family} ${s.given}`, persona: persona(s), situation, history: s.talk.slice(-8), maxWords: 30 }); if (r !== undefined) { if (r) s.talk.push({ who: s.given, text: r }); return r; } }
        const r = rude ? GK.pick(s.tone === 'delinquent' ? ['Say that again. I dare you.', 'You want a fight?'] : ['…wow. Okay.', 'Rude.', 'Excuse me?!']) : /rumou?r|heard|gossip/i.test(text) && known.length ? `${GK.pick(RUMOR_OPEN[s.tone] || [''])}${GK.pick(known)}.` : /name/i.test(text) ? `It's ${s.family}. ${s.family} ${s.given}.` : /club/i.test(text) ? `I'm in the ${s.club} club.` : /basket|game|match/i.test(text) ? GK.pick(['The basketball club? I heard they\'re desperate for players.', 'I don\'t really watch basketball.', 'You play? Huh.']) : GK.pick(REPLY[s.tone]);
        s.talk.push({ who: s.given, text: r });
        return r;
      },
      buttons: [{ label: s.remembered ? '★ Remembered' : 'Remember ★', cls: s.remembered ? 'alt' : 'go', fn: (c) => remember(s, c) }, { label: 'Leave', cls: 'alt', fn: (c) => { c.close(); s.chat = false; } }],
    });
    // others notice who you hang out with
    if (first) SC.witness('talk', SC.me.fl, SC.me.x, SC.me.y, [s], Math.random() < 0.5 ? `${GK.myLook().name} was talking with ${s.family} ${s.given} from ${s.cls}` : null);
    return ctl;
  };
  // REMEMBER: they become an official character, with a sheet the AI writes from what happened
  async function remember(s, ctl) {
    if (s.remembered) return;
    ctl.say('them', '…'); ctl.typing(true);
    let sheet = null;
    if (GK.llm.on('aiRemember')) {
      const sys = `${GK.llm.world}\nWrite a short character sheet for a background student the player just decided to remember, based on their tone, their conversation with the player, rumors they heard and things they witnessed. Invent concrete, grounded details (a want, a flaw, a habit). Reply JSON {"bio": 2-3 sentences, "traits": [3 words], "likes": [2], "dislikes": [2], "quirk": short, "toward_player": one sentence}.`;
      sheet = await GK.llm.json(sys, `${persona(s)}\nConversation: ${(s.talk || []).map((h) => h.who + ': ' + h.text).join(' / ')}\nWitnessed: ${s.memories.map((m) => m.what).join('; ') || 'nothing yet'}`, { maxTokens: 320 });
    }
    if (!sheet) {
      const T = { cheerful: ['upbeat', 'loud', 'loyal'], shy: ['quiet', 'observant', 'kind'], sarcastic: ['dry', 'sharp', 'secretly soft'], serious: ['strict', 'focused', 'fair'], gossip: ['nosy', 'social', 'dramatic'], delinquent: ['proud', 'blunt', 'protective'], airhead: ['dreamy', 'forgetful', 'warm'], nerd: ['precise', 'curious', 'awkward'], sporty: ['energetic', 'competitive', 'simple'], cold: ['distant', 'calm', 'hard to read'], polite: ['proper', 'careful', 'patient'], dramatic: ['theatrical', 'emotional', 'bold'] }[s.tone];
      sheet = { bio: `${s.given} is in ${s.cls} and the ${s.club} club. ${s.tone === 'delinquent' ? 'Hangs around behind the gym more than in class.' : s.tone === 'gossip' ? 'Knows every rumor in the school before it happens.' : s.tone === 'shy' ? 'Rarely talks first, but notices everything.' : 'Just another student — or so it seems.'}`, traits: T, likes: [s.club, GK.pick(['melon bread', 'rainy days', 'manga', 'karaoke', 'cats', 'the rooftop'])], dislikes: [GK.pick(['math', 'mornings', 'loud people', 'the vice principal', 'PE'])], quirk: GK.pick(['hums when nervous', 'always has snacks', 'never takes off their headphones', 'doodles on everything']), toward_player: s.brain.likesYou > 0.05 ? 'Thinks you\'re alright.' : s.brain.likesYou < -0.05 ? 'Is not a fan of you.' : 'Hasn\'t decided about you yet.' };
    }
    Object.assign(s, { remembered: true, bio: sheet.bio, traits: sheet.traits || [], likes: sheet.likes || [], dislikes: sheet.dislikes || [], quirk: sheet.quirk || '', toward: sheet.toward_player || '', firstMet: s.firstMet || `Day ${SC.day}` });
    saveCast();
    ctl.typing(false); ctl.say('them', `(${s.given} will remember this too.)`);
    ctl.buttons([{ label: '★ Remembered', cls: 'alt', fn: () => {} }, { label: 'Leave', cls: 'alt', fn: (c) => { c.close(); s.chat = false; } }]);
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
    const card = GK.hud.modal(`<h2>Journal</h2><p class="muted">People you've chosen to remember. They keep their memories between sessions.</p><div class="jlist">${cast.map((s) => `<button class="jrow" data-id="${s.id}"><img src="${GK.talk.portraitURL(s.look, s)}"><span><b>${esc(s.family + ' ' + s.given)}</b><small>${s.cls} · ${s.club} · ${s.tone} · last seen: ${esc(s.gone ? 'went home' : SM.spotAt(s.fl, s.x, s.y))}</small></span></button>`).join('') || '<p class="muted">Nobody yet — talk to someone and press Remember.</p>'}</div><div class="row end"><button class="btn" data-back id="jOk">Close</button></div>`, 'wide');
    card.querySelectorAll('.jrow').forEach((b) => (b.onclick = () => profile(cast.find((s) => s.id === b.dataset.id))));
    card.querySelector('#jOk').onclick = () => { GK.hud.close(); GK.paused = false; };
  };
  function profile(s) {
    const card = GK.hud.modal(`<div class="prof"><img src="${GK.talk.portraitURL(s.look, s)}"><div><h2>${esc(s.family + ' ' + s.given)}</h2><p class="muted">${s.cls} · ${s.club} club · ${s.tone} · met ${esc(s.firstMet || '')}</p></div></div>
      <p>${esc(s.bio || '')}</p>
      <p class="small"><b>Traits</b> ${esc((s.traits || []).join(', '))} · <b>Likes</b> ${esc((s.likes || []).join(', '))} · <b>Dislikes</b> ${esc((s.dislikes || []).join(', '))}${s.quirk ? ' · <b>Quirk</b> ' + esc(s.quirk) : ''}</p>
      <p class="small"><b>Toward you</b> ${esc(s.toward || '')}</p>
      <h3>Memories</h3><div class="log">${(s.memories || []).slice(-10).reverse().map((m) => `<div><i>Day ${m.day} ${m.t}</i> ${esc(m.what)}</div>`).join('') || '<p class="muted">Nothing yet.</p>'}</div>
      <label class="crow"><span>Portrait</span><input type="file" accept="image/*" id="pImg"></label>
      <div class="row end"><button class="btn ghost" id="pForget">Forget</button><button class="btn" data-back id="pOk">Back</button></div>`, 'wide');
    card.querySelector('#pOk').onclick = SC.journal;
    card.querySelector('#pForget').onclick = () => { s.remembered = false; saveCast(); SC.journal(); };
    card.querySelector('#pImg').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), k = Math.min(1, 256 / Math.max(img.width, img.height)); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); s.portrait = c.toDataURL('image/jpeg', 0.85); saveCast(); profile(s); }; img.src = rd.result; }; rd.readAsDataURL(f); };
  }

  // ---------------------------------------------------------------- the HUD
  function buildHud() {
    let hud = $('#schoolHud'); if (hud) hud.remove();
    hud = h(`<div id="schoolHud"><div class="shTop"><div class="shClock"><b id="shTime"></b><small id="shDay"></small></div><div class="shSpot" id="shSpot"></div><button class="mini" id="shMenu">MENU</button></div>
      <div class="shBtns"><button class="act big" id="shTalk"><b>TALK</b></button><button class="act" id="shPlay"><b>PLAY</b></button><button class="act sm" id="shJournal"><b>JOURNAL</b></button></div><div id="shWho"></div></div>`);
    $('#game').appendChild(hud);
    if (!$('#schoolBubbles')) $('#game').appendChild(h('<div id="schoolBubbles"></div>'));
    hud.querySelector('#shTalk').onclick = () => SC.talkTo(SC.near);
    hud.querySelector('#shJournal').onclick = () => SC.journal();
    hud.querySelector('#shPlay').onclick = () => { const ST = GK.settings; SC.stop(); GK.mode = 'school-match'; GK.start({ mode: ST.mode, minutes: ST.minutes, difficulty: ST.difficulty }); };
    hud.querySelector('#shMenu').onclick = () => { GK.paused = true; const card = GK.hud.modal(`<h2>School</h2><div class="col"><button class="btn" id="smRes">Resume</button><button class="btn ghost" id="smChar">Your character</button><button class="btn ghost" id="smAI">AI settings</button><button class="btn ghost" id="smQuit">Back to the title</button></div>`); card.querySelector('#smRes').onclick = () => { GK.hud.close(); GK.paused = false; }; card.querySelector('#smChar').onclick = () => GK.hud.customize(() => { GK.hud.close(); GK.paused = false; SC.me.look = null; }); card.querySelector('#smAI').onclick = () => GK.hud.aiSettings(() => { GK.hud.close(); GK.paused = false; }); card.querySelector('#smQuit').onclick = () => { GK.hud.close(); GK.paused = false; SC.stop(); GK.hud.title(); }; };
  }
  function hudFrame() {
    const t = $('#shTime'); if (!t) return;
    t.textContent = clockStr(SC.t); $('#shDay').textContent = `Day ${SC.day} · ${PERIOD_NAME[PERIOD(SC.t)]}`; $('#shSpot').textContent = SC.spot || '';
    $('#shTalk').classList.toggle('off', !SC.near);
    $('#shWho').textContent = SC.near ? `${nameOf(SC.near)} · ${SC.near.tone}` : '';
    $('#shPlay').style.display = /Gym/.test(SC.spot || '') ? '' : 'none';
  }

  // ---------------------------------------------------------------- rendering
  function myLook() {
    const L = GK.myLook();
    return { skin: L.skin, hair: L.hair, hairStyle: L.hairStyle, eye: L.eye, glasses: L.glasses, band: L.band, outfit: L.gender === 'f' ? 'sailor' : 'gakuran', h: L.gender === 'f' ? 162 : 178 };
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
