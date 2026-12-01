// Gakusei — STORY MODE: five save slots, one life. You're a transfer student (a gaijin) at Seirin High, on the
// basketball club. Every day starts in your room; the door takes you to school or out into town. Time runs at a
// minute every half second. Weekday mornings are class (a cognitive game, then it's noon); Mon–Fri 15:30–19:30 is
// practice (Riko's drills, then a scrimmage); Sundays are practice games against other schools. Everyone has a
// schedule and a life of their own (story_people.js). Sleep at home to end the day. Everything is saved per slot.
'use strict';
(function (GK) {
  const ST = (GK.story = { on: false, S: null });
  const WD = GK.world, SP = GK.sprites, PS = 16;
  const $ = (s) => document.querySelector(s), esc = GK.esc;
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const MIN_PER_SEC = 2;             // one game minute every half second
  const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  ST.WEEK = WEEK;
  ST.wd = (day) => ((day - 1) % 7 + 7) % 7;          // 0 = Monday (day 1 is a Monday in April)
  ST.clock = (t) => `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const SCHOOL = new Set(['1F', '2F', 'roof', 'gym', 'canteen']);
  ST.atSchool = (map) => SCHOOL.has(map || (ST.S && ST.S.map));
  ST.YOUR_CLASS = '1-B';
  // the part of the day
  ST.period = function (t, wd) {
    if (t < 7 * 60) return 'night';
    if (t < 8 * 60 + 25) return 'morning';
    if (wd >= 5) return t < 12 * 60 ? 'weekend morning' : t < 18 * 60 ? 'weekend' : t < 22 * 60 ? 'evening' : 'night';
    if (t < 12 * 60 + 20) return 'class';
    if (t < 13 * 60 + 10) return 'lunch';
    if (t < 15 * 60 + 20) return 'class2';
    if (t < 19 * 60 + 30) return 'practice';
    if (t < 22 * 60) return 'evening';
    return 'night';
  };
  const PNAME = { morning: 'Morning', class: 'Class', lunch: 'Lunch break', class2: 'Class', practice: 'Club practice', evening: 'Evening', night: 'Night', 'weekend morning': 'Weekend', weekend: 'Weekend' };
  ST.periodName = () => PNAME[ST.period(ST.S.t, ST.wd(ST.S.day))];
  ST.when = () => `${WEEK[ST.wd(ST.S.day)]}, day ${ST.S.day}, ${ST.clock(ST.S.t)} (${ST.periodName()})`;
  ST.absMin = () => ST.S.day * 1440 + ST.S.t;

  // ================================================================ save slots
  const META = (n) => GK.store.raw.get('storyMeta' + n, null);
  ST.slots = function () {
    GK.mode = 'title';
    const rows = [1, 2, 3, 4, 5].map((n) => { const m = META(n); return `<div class="slot ${m ? '' : 'empty'}"><div><b>Slot ${n}</b>${m ? `<small>${esc(m.name)} · ${esc(m.when)}<br>${esc(m.place)} · saved ${new Date(m.at).toLocaleString()}</small>` : '<small>Empty</small>'}</div><div class="row">${m ? `<button class="btn small" data-go="${n}">Continue ▶</button><button class="btn small ghost" data-del="${n}">🗑</button>` : `<button class="btn small" data-new="${n}">New story</button>`}</div></div>`; }).join('');
    const card = GK.hud.modal(`<h2>📖 Story</h2><p class="muted small">You transfer into <b>Seirin High</b> — first year, class ${ST.YOUR_CLASS}, a foreigner nobody knows, joining a basketball club that's barely a year old. Five separate lives (slots); each keeps its own people, phone, reputation and stats.</p><div class="slots">${rows}</div><div class="row end"><button class="btn ghost" data-back id="slBack">Back</button></div>`, 'wide');
    card.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { GK.hud.close(); ST.load(+b.dataset.go); }));
    card.querySelectorAll('[data-new]').forEach((b) => (b.onclick = () => { GK.hud.close(); ST.newGame(+b.dataset.new); }));
    card.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { if (!confirm(`Delete slot ${b.dataset.del}? This can't be undone (unless you have a backup).`)) return; ST.wipe(+b.dataset.del); ST.slots(); }));
    card.querySelector('#slBack').onclick = () => GK.hud.title();
  };
  ST.wipe = function (n) {
    ['story' + n, 'storyMeta' + n].forEach((k) => GK.store.raw.del(k));
    ['threads', 'numbers', 'inbox', 'rep', 'hp', 'chatlog'].forEach((k) => GK.store.raw.del('story' + n + ':' + k));
  };
  ST.newGame = function (n) {
    ST.wipe(n);
    const L = GK.myLook();
    ST.S = {
      v: 1, slot: n, seed: (Date.now() % 100000) + n * 7919, created: Date.now(), name: L.name || 'You',
      day: 1, t: 7 * 60, map: 'home', x: 4.6, y: 4.2, face: Math.PI / 2,
      radar: GK.fixRadar(GK.settings.radar), money: 5000, ppl: {}, rumors: [], flags: {}, done: {}, inv: [], companions: [], stats: { trainings: 0, classes: 0, games: 0, wins: 0 },
    };
    ST.scope(); GK.store.set('rep', { score: GK.settings.story !== false ? -35 : 0, known: {}, deeds: [] }); GK.fight.setHp(100);
    ST.start(true);
  };
  ST.load = function (n) {
    const S = GK.store.raw.get('story' + n, null); if (!S) { ST.newGame(n); return; }
    ST.S = S; ST.scope(); ST.start(false);
  };
  ST.scope = function () { GK.store.scope = ST.S ? 'story' + ST.S.slot : null; GK.chatlog && GK.chatlog.reload && GK.chatlog.reload(); GK.phone && GK.phone.updateBadge(); };
  ST.save = function () {
    const S = ST.S; if (!S) return;
    GK.people && GK.people.saveAll();
    try { localStorage.setItem('gk_story' + S.slot, JSON.stringify(S)); } catch (e) { GK.emit('toast', 'Could not save (storage full?)'); }
    try { localStorage.setItem('gk_storyMeta' + S.slot, JSON.stringify({ name: S.name, when: `Day ${S.day} · ${WEEK[ST.wd(S.day)]} ${ST.clock(S.t)}`, place: WD.spotAt(S.map, S.x, S.y), at: Date.now() })); } catch (e) { /* */ }
  };

  // ================================================================ start / stop
  ST.start = function (fresh) {
    GK.mode = 'story'; ST.on = true; GK.match = null; GK.paused = false; GK.freeze = false;
    $('#game').classList.add('school', 'story'); $('#hud').classList.remove('hidden');
    GK.music && GK.music.setMode('world');
    ST.me = { map: ST.S.map, x: ST.S.x, y: ST.S.y, vx: 0, vy: 0, face: ST.S.face || 0, anim: 0, speed: 0, user: true };
    GK.people.init(ST.S);
    buildHud();
    ST.lastPer = null; ST.portalCd = 0.8;
    if (fresh) setTimeout(() => ST.intro(), 600);
    else GK.emit('toast', `${WEEK[ST.wd(ST.S.day)]}, day ${ST.S.day} — ${WD.spotAt(ST.S.map, ST.S.x, ST.S.y)}`, 3);
  };
  ST.stop = function () {
    if (!ST.on) return;
    ST.syncMe(); ST.save(); ST.on = false;
    $('#game').classList.remove('school', 'story');
    const hud = $('#storyHud'); if (hud) hud.remove(); const bl = $('#storyBubbles'); if (bl) bl.innerHTML = '';
    GK.store.scope = null; GK.chatlog && GK.chatlog.reload && GK.chatlog.reload(); GK.phone && GK.phone.updateBadge();
  };
  ST.syncMe = () => { const p = ST.me, S = ST.S; if (!p || !S) return; S.map = p.map; S.x = p.x; S.y = p.y; S.face = p.face; };
  ST.intro = function () {
    GK.paused = true;
    const card = GK.hud.modal(`<h2>Day 1 · Monday, April</h2><p>You wake up in a tiny apartment in a city you don't know yet. New country, new language, new school: <b>Seirin High</b>, class <b>${ST.YOUR_CLASS}</b>.</p><p>You signed up for the basketball club. Practice is every weekday <b>15:30–19:30</b> in the gym — today is your first one. Classes start at <b>8:30</b>.</p><p class="muted small">Walk to the door to leave. Talk with Ⓐ (hold it to say something to everyone nearby). Nobody knows you yet — your phone is empty.</p><div class="row end"><button class="btn" id="inOk">Get up ▶</button></div>`, 'wide');
    card.querySelector('#inOk').onclick = () => { GK.hud.close(); GK.paused = false; };
  };

  // ================================================================ the frame
  ST.frame = function (dt) {
    if (!ST.on) return;
    dt = Math.min(dt, 0.05);
    if (!GK.paused && !GK.freeze && !(GK.mini && GK.mini.active)) update(dt);
    render();
  };
  // what you hear around you: the city, birds at school, crickets at night, rain
  function sound(dt) {
    const A = GK.audio; if (!A || !A.ambience) return;
    const m = WD.get(ST.me.map), t = ST.S.t, night = t >= 19 * 60 || t < 5 * 60 + 30, rain = m.outdoor && GK.events && GK.events.rain();
    const kind = ST.me.map === 'town' ? (night && t > 22 * 60 ? 'night' : 'city') : m.outdoor ? (night ? 'night' : 'school') : null;
    A.ambience(kind, 1, rain); A.ambTick(dt);
  }
  ST.stepSound = function (p, dt) {
    if (!GK.audio || p.speed < 0.8) return;
    p.stepD = (p.stepD || 0) + p.speed * dt; if (p.stepD < (p.run ? 1.3 : 0.85)) return; p.stepD = 0;
    const m = WD.get(p.map), t = m.tiles[Math.floor(p.y) * m.W + Math.floor(p.x)], T = WD.T;
    GK.audio.step(t === T.grass || t === T.field || t === T.dirt || t === T.sand ? 'grass' : t === T.wood || t === T.gym || t === T.mat || t === T.tatami || t === T.deck || t === T.carpet ? 'wood' : t === T.tile || t === T.hall || t === T.bath || t === T.stairs ? 'tile' : 'asphalt');
  };
  function update(dt) {
    const S = ST.S;
    sound(dt);
    // time (it crawls while you're in a conversation)
    const k = GK.chat.active ? 0.2 : 1;
    S.t += dt * MIN_PER_SEC * k;
    ST.healT = (ST.healT || 0) + dt * MIN_PER_SEC; if (ST.healT > 12) { ST.healT = 0; if (GK.fight.hp() < 100) GK.fight.heal(1); }
    if (S.t >= 24 * 60) { S.t -= 24 * 60; S.day++; GK.people.newDay(); }
    if (S.t >= 1 * 60 && S.t < 6 * 60 && S.map !== 'home') { passOut(); return; }
    events();
    if (!GK.chat.active) moveMe(dt);
    GK.people.update(dt);
    if (ST.me.map === 'town') WD.traffic.update(dt, ST.me, GK.people.onThisMap());
    GK.events && GK.events.update(dt);
    ST.saveT = (ST.saveT || 0) + dt; if (ST.saveT > 20) { ST.saveT = 0; ST.syncMe(); ST.save(); }
  }

  // ================================================================ the day's events (bells, class, practice, games)
  function events() {
    const S = ST.S, wd = ST.wd(S.day), per = ST.period(S.t, wd), d = S.done[S.day] = S.done[S.day] || {};
    if (per !== ST.lastPer) {
      const at = ST.atSchool(ST.me.map);
      if (ST.lastPer != null && at && wd < 5 && ['class', 'lunch', 'class2', 'practice'].includes(per)) GK.emit('sfx', 'chime');
      ST.lastPer = per;
      if (per === 'class' && wd < 5 && !d.am) GK.emit('toast', at ? `🔔 Homeroom — go to Class ${ST.YOUR_CLASS} (1F)` : '🔔 Classes are starting at school…', 4);
      if (per === 'class2' && wd < 5 && !d.pm) GK.emit('toast', at ? `🔔 Afternoon classes — Class ${ST.YOUR_CLASS} (optional)` : '🔔 Afternoon classes have started', 3.5);
      if (per === 'lunch' && wd < 5) GK.emit('toast', '🍙 Lunch break', 2.5);
      if (per === 'practice' && wd < 5 && !d.train) GK.emit('toast', '🏀 Practice is starting — the GYM (east of the main building)', 5);
      if (per === 'evening' && wd < 5 && !d.train && !d.trainMissed) { d.trainMissed = true; GK.people.missedPractice(); }
    }
    if (wd === 6 && S.t >= 9 * 60 + 30 && S.t < 9 * 60 + 31 && !d.gameCall) { d.gameCall = true; GK.emit('toast', `🏀 Practice game at 10:00 in the gym — vs ${ST.opponentOf(S.day).name}`, 5); }
    if (wd === 6 && S.t >= 13 * 60 && !d.game && !d.gameMissed) { d.gameMissed = true; GK.people.missedPractice(true); }
    // walking into your classroom during class time
    const me = ST.me, spot = ST.spot || '';
    if (wd < 5 && spot === 'Class ' + ST.YOUR_CLASS && !GK.chat.active) {
      if (per === 'class' && !d.am && S.t < 12 * 60) ST.classSession('am');
      else if (per === 'class2' && !d.pm && S.t < 15 * 60) ST.classSession('pm');
    }
    // the gym: practice (weekdays — once everyone's there) or the practice game (Sunday)
    if (me.map === 'gym' && wd < 5 && S.t >= 15 * 60 && S.t < 19 * 60 && !d.train) practiceTick(d);
    else if (me.map === 'gym' && !GK.chat.active && wd === 6 && S.t >= 9 * 60 + 40 && S.t < 12 * 60 + 30 && !d.game) ST.practiceGame();
  }
  function passOut() {
    const S = ST.S; GK.chat.active && GK.chat.close();
    fade(() => { S.day++; S.t = 7 * 60 + 10; ST.me.map = 'home'; ST.me.x = 4.6; ST.me.y = 4.2; GK.fight.setHp(70); GK.people.newDay(); GK.people.onMap('home'); GK.rep.add(-1, 'was out wandering until dawn', 'reckless'); GK.emit('toast', 'You passed out somewhere… you wake up at home, exhausted.', 4); ST.save(); });
  }
  function fade(mid, after) {
    const f = $('#fadeBlack') || $('#game').appendChild(h('<div id="fadeBlack"></div>'));
    f.classList.add('on'); GK.paused = true;
    setTimeout(() => { mid && mid(); setTimeout(() => { f.classList.remove('on'); GK.paused = false; after && after(); }, 250); }, 380);
  }
  ST.fade = fade;

  // ---------------------------------------------------------------- class (a cognitive game, then the bell)
  const SUBJECTS = [['Mathematics', 'math', 'Takeda-sensei'], ['English', 'stroop', 'Ms. Ogura'], ['Japanese', 'memory', 'Kobayashi-sensei'], ['History', 'plays', 'Mr. Hirano'], ['Physics', 'eagle', 'Dr. Sakai'], ['Biology', 'react', 'Ms. Fujii'], ['P.E.', 'mash', 'Coach Ōno'], ['Music', 'rhythm', 'Ms. Kanda'], ['Ethics', 'count', 'Kamiya-sensei']];
  // a different subject every period (never the same game twice in a row)
  function subjectFor(S, part) {
    const r = GK.seeded((S.seed || 1) + S.day * 97 + (part === 'pm' ? 13 : 0));
    let k = Math.floor(r() * SUBJECTS.length);
    if (SUBJECTS[k][1] === S.lastClassKind) k = (k + 1 + Math.floor(r() * (SUBJECTS.length - 1))) % SUBJECTS.length;
    return SUBJECTS[k];
  }
  ST.classSession = function (part) {
    const S = ST.S, d = S.done[S.day]; d[part] = true;
    const subj = subjectFor(S, part); S.lastClassKind = subj[1];
    const late = part === 'am' ? S.t > 8 * 60 + 45 : S.t > 13 * 60 + 25;
    GK.paused = true;
    const card = GK.hud.modal(`<h2>📚 ${subj[0]}</h2><p class="muted">${esc(subj[2])} · Class ${ST.YOUR_CLASS}${late ? ' · <b>you\'re late</b>' : ''}</p><p>${late ? `"${GK.pick(['You\'re late. Sit down.', 'Nice of you to join us.', 'Again? Sit.'])}"` : `"${GK.pick(['Alright, settle down.', 'Eyes on the board.', 'Pop quiz! Don\'t groan.'])}"`}</p><p class="small">Class is a one-minute game (${esc(GK.mini.KINDS[subj[1]])}). Do well and people notice; after the bell it's ${part === 'am' ? 'lunch' : 'free time'}.</p><div class="row end"><button class="btn" id="clGo">Start ▶</button></div>`, 'wide');
    card.querySelector('#clGo').onclick = () => {
      GK.hud.close();
      GK.mini.run(subj[1], { title: subj[0], sub: subj[2], level: 1 + Math.floor(S.day / 10) }, (f) => {
        S.stats.classes++;
        if (late) GK.rep.add(-1, 'came late to class', 'late');
        if (f >= 0.8) { GK.rep.add(1, `aced ${subj[0]}`, 'smart'); GK.people.classWitness(`${S.name} aced the ${subj[0]} quiz`); }
        else if (f < 0.25) GK.people.classWitness(`${S.name} completely bombed the ${subj[0]} quiz`);
        S.t = part === 'am' ? 12 * 60 + 20 : 15 * 60 + 20; ST.lastPer = null;
        GK.people.relocateAll();
        GK.emit('toast', `🔔 ${part === 'am' ? 'Lunch!' : 'Classes are over.'} ${Math.round(f * 100)}% on ${subj[0]}`, 3);
        ST.save();
      });
    };
  };

  // ---------------------------------------------------------------- practice starts when the team is all there
  // Everyone who's at school today (skippers don't count) has to be in the gym. Until it starts you can talk to anyone;
  // talking to Riko lets you start it; 30 minutes after everyone's in, Riko loses it and starts it herself. Show up more
  // than 30 minutes late and they're already running laps.
  const PRACTICE_AT = 15 * 60 + 20;
  ST.practiceState = function () {
    const S = ST.S, d = S.done[S.day] || {}, P = GK.people;
    const exp = P.team().concat(P.get('riko') ? [P.get('riko')] : []).filter((p) => { if (p.follow) return true; const g = P.plan(p); return !g.hidden && g.map === 'gym'; });
    const here = exp.filter((p) => p.map === 'gym' && (p.follow || p.state !== 'walk' || p.laps));
    return { exp, here, ready: !!exp.length && here.length >= exp.length, d };
  };
  ST.canStartPractice = function () {
    const S = ST.S; if (!S || ST.me.map !== 'gym') return false;
    const wd = ST.wd(S.day), d = S.done[S.day] || {};
    return wd < 5 && S.t >= PRACTICE_AT - 5 && S.t < 19 * 60 && !d.train;
  };
  function practiceTick(d) {
    const S = ST.S, P = GK.people, t = S.t, riko = P.get('riko');
    if (t < PRACTICE_AT) { if (!d.earlyNote) { d.earlyNote = true; GK.emit('toast', '🏀 Practice is at 15:20 — the team\'s still in class', 3); } return; }
    if (d.gymIn == null) {
      d.gymIn = t;
      if (t > PRACTICE_AT + 30) { // you're over half an hour late: they're already running
        P.atPractice(); P.laps(true); d.lateStart = t + 6;
        if (riko) setTimeout(() => P.bubble(riko, GK.pick(['THERE you are! Everyone\'s been running for half an hour!', 'LATE! Look at them — they\'re on lap forty because of you!']), 3.5), 300);
        GK.emit('banner', { text: 'YOU\'RE LATE', sub: 'The team is already running laps', kind: 'ref' });
      }
    }
    if (d.lateStart != null) { if (t >= d.lateStart && !GK.chat.active) { P.laps(false); ST.training({ late: true }); } return; }
    const st = ST.practiceState();
    if (d.readyAt == null && (st.ready || t > PRACTICE_AT + 70)) {
      d.readyAt = Math.max(t, d.gymIn);
      if (riko && riko.map === 'gym') P.bubble(riko, st.ready ? GK.pick(['Everyone\'s here! Warm up — we start soon.', 'Okay, everyone\'s in. Stretch! I\'ll call it.']) : 'Whoever isn\'t here yet is running double tomorrow!', 3.4);
    }
    if (d.readyAt != null && t - d.readyAt >= 30) {
      if (GK.chat.active) GK.chat.close();
      GK.emit('shake', 5); GK.emit('banner', { text: 'RIKO: "LINE UP!!"', sub: 'Thirty minutes of chit-chat is enough', kind: 'big' });
      if (riko) P.bubble(riko, 'WHAT ARE YOU ALL DOING?! PRACTICE. STARTS. NOW!!', 3);
      setTimeout(() => { if (!d.train && ST.on) ST.training({ yelled: true }); }, 900);
      d.readyAt = 1e9;
    }
  }
  ST.practiceGoal = function () {
    const S = ST.S, d = S.done[S.day] || {};
    if (ST.me.map !== 'gym') return '🏀 Practice — the gym';
    if (S.t < PRACTICE_AT) return '🏀 Practice at 15:20';
    if (d.lateStart != null) return '🏃 They\'re running laps…';
    const st = ST.practiceState();
    if (d.readyAt == null) return `🏀 Waiting for the team (${st.here.length}/${st.exp.length}) — talk to Riko to start`;
    return `🏀 Talk to Riko to start · she starts in ${Math.max(0, Math.ceil(30 - (S.t - d.readyAt)))} min`;
  };
  // ---------------------------------------------------------------- practice: Riko's drills (two cognitive games), then a scrimmage
  const DRILLS = [['eagle', 'Eagle Eye drill', '"Track the ball. Izuki-kun does this in his sleep."'], ['react', 'Whistle starts', '"First step wins the game. Go on the whistle!"'], ['plays', 'Set plays', '"Memorise the play — if you mess it up, laps!"'], ['memory', 'Floor reading', '"Where were the defenders? Show me."'], ['math', 'Clock math', '"Score, time, fouls — do the math in your head. Fast!"'], ['mash', 'Suicides', '"Baseline to baseline. Under the time or we do it again!"'], ['count', 'Court vision', '"Count the passes. Eyes EVERYWHERE!"'], ['rhythm', 'Ladder footwork', '"Stay on the beat — footwork is rhythm!"']];
  ST.training = function (o = {}) {
    const S = ST.S, d = S.done[S.day] = S.done[S.day] || {}; if (d.train) return; d.train = true;
    if (GK.chat.active) GK.chat.close();
    const first = !S.flags.firstTraining, late = !!o.late;
    GK.people.laps(false); GK.people.atPractice();
    const riko = GK.people.get('riko'), team = GK.people.team().filter((p) => p.map === 'gym');
    const opener = first
      ? [{ who: 'riko', say: 'Alright, line up! You — the transfer student. I\'m Aida Riko, the coach. Yes, the coach.' }, { who: 'riko', say: 'First, take your shirt off. *studies you* …hm. I\'ll be reading your numbers from now on.' }]
      : late ? [{ who: 'riko', say: GK.pick(['You\'re LATE. Everyone ran without you — twenty extra laps after this.', 'Do you know what time it is? They\'ve been running for half an hour. Triple menu for you.']) }]
      : o.yelled ? [{ who: 'riko', say: GK.pick(['Thirty minutes of chatting?! Are we a tea club?! LINE UP!', 'I said WARM UP, not GOSSIP! Drills! NOW!']) }]
      : [{ who: 'riko', say: GK.pick(['Okay everyone, drills first, then we play!', 'Warm up done? Good. Today\'s menu is brutal.', 'Listen up! Drills, then a scrimmage.']) }];
    if (late) { GK.people.bond('riko', -3); team.filter((p) => GK.hasTrait(p.d, 'punctual')).forEach((p) => GK.people.bond(p.id, -1)); }
    GK.people.converse([riko].concat(team.slice(0, 3)), { title: 'PRACTICE', meet: true, opener, freeze: true, quick: [{ label: 'Let\'s go ▶', cls: 'go', fn: (c) => c.close() }], onClose: () => runDrills(first) });
  };
  function runDrills(first) {
    const S = ST.S, last = S.lastDrills || [], pick = GK.shuffle(DRILLS.filter((d) => !last.includes(d[0]))).slice(0, 2); S.lastDrills = pick.map((d) => d[0]);
    let total = 0;
    const one = (i) => {
      if (i >= pick.length) return scrimmage(first, total / pick.length);
      const [kind, title, say] = pick[i];
      GK.mini.run(kind, { title: `Drill ${i + 1} · ${title}`, sub: 'Riko: ' + say.replace(/"/g, ''), level: 1 + Math.floor(S.stats.trainings / 6) }, (f) => { total += f; one(i + 1); });
    };
    one(0);
  }
  // first-years vs second-years (the first day, and most days); Riko changes it up when she feels like it
  function scrimmage(first, drillF) {
    const S = ST.S, P = GK.people;
    const here = P.team().filter((p) => !p.d.injured || S.flags.kiyoshiBack).map((p) => p.id);
    const firsts = here.filter((id) => P.get(id).d.year === 1), seconds = here.filter((id) => P.get(id).d.year === 2);
    const mood = first ? 'years' : GK.pick(['years', 'years', 'years', 'mix3', 'mix4', 'mix5']);
    let n = 5, mine, theirs;
    if (mood === 'years') { mine = firsts.slice(0, 4); theirs = seconds.slice(0, 5); }
    else { n = mood === 'mix3' ? 3 : mood === 'mix4' ? 4 : 5; const all = GK.shuffle(here.slice()); mine = all.slice(0, n - 1); theirs = all.slice(n - 1, n * 2 - 1); }
    n = Math.min(n, mine.length + 1, theirs.length);
    const label = mood === 'years' ? 'First-years vs second-years' : `${n}-on-${n}, Riko\'s picks`;
    S.pendingMatch = { kind: 'training', drillF, label, mine, theirs, n };
    const card = GK.hud.modal(`<h2>🏀 Scrimmage</h2><p><b>${esc(label)}</b></p><p class="small">You: ${mine.map((id) => esc(P.get(id).name)).join(', ')}<br>Them: ${theirs.slice(0, n).map((id) => esc(P.get(id).name)).join(', ')}</p><div class="row end"><button class="btn" id="scGo">Tip off ▶</button></div>`, 'wide');
    GK.paused = true;
    card.querySelector('#scGo').onclick = () => { GK.hud.close(); ST.playMatch({ n, mine, theirs, court: 'seirin', minutes: 3, homeDef: GK.TEAMS.seirin, awayDef: GK.TEAMS.seirinB, kind: 'training' }); };
  }
  // ---------------------------------------------------------------- Sunday practice games
  const RIVALS = ['kaijo', 'shutoku', 'random', 'too', 'yosen', 'random', 'rakuzan'];
  ST.opponentOf = (day) => { const k = RIVALS[Math.floor(day / 7) % RIVALS.length]; return k === 'random' ? GK.randomTeamDef(day * 31) : GK.TEAMS[k]; };
  ST.practiceGame = function () {
    const S = ST.S, d = S.done[S.day]; if (d.game) return; d.game = true;
    const opp = ST.opponentOf(S.day), k = RIVALS[Math.floor(S.day / 7) % RIVALS.length], P = GK.people;
    const mine = P.team().filter((p) => !p.d.injured || S.flags.kiyoshiBack).map((p) => p.id);
    const roster = GK.rosterFor(k, S.day * 101);
    GK.paused = true;
    const away = Math.floor(S.day / 7) % 2 === 1; // every other Sunday it's at their school (their gym, their colours)
    const card = GK.hud.modal(`<h2>🏀 Practice game${away ? ' (away)' : ''}</h2><p>Seirin vs <b>${esc(opp.name)}</b>${away ? ` — at ${esc(opp.name)}'s gym` : ''}</p><p class="small">Riko: "${away ? 'Their gym, their crowd. Doesn\'t matter — we win.' : 'They came all the way here. Show them who we are!'}"</p><div class="row end"><button class="btn" id="pgGo">Tip off ▶</button></div>`, 'wide');
    card.querySelector('#pgGo').onclick = () => { GK.hud.close(); ST.playMatch({ n: 5, mine, theirsRoster: roster, court: away ? 'away' : 'seirin', minutes: 4, homeDef: GK.TEAMS.seirin, awayDef: opp, kind: 'game', oppName: opp.name }); };
  };
  // ---------------------------------------------------------------- any game from the story (practice, pickup, a challenge)
  // o = { n, mine: [ids], theirs: [ids] | theirsRoster: [d], court, minutes, homeDef, awayDef, kind }
  ST.playMatch = function (o) {
    const P = GK.people, S = ST.S;
    ST.syncMe(); ST.save();
    const home = o.mine.map((id) => P.rosterEntry(id)).filter(Boolean);
    const away = o.theirsRoster || o.theirs.map((id) => P.rosterEntry(id)).filter(Boolean);
    S.pendingMatch = Object.assign({}, S.pendingMatch && S.pendingMatch.kind === o.kind ? S.pendingMatch : {}, { kind: o.kind, n: o.n, mine: o.mine, theirs: o.theirs || null, oppName: o.oppName || null, court: o.court, startT: S.t, startDay: S.day, street3: !!S.pendingStreet3, bet: S.pendingBet || 0 });
    S.pendingStreet3 = false; S.pendingBet = 0;
    ST.on = false; $('#game').classList.remove('school', 'story'); const hud = $('#storyHud'); if (hud) hud.style.display = 'none'; const bl = $('#storyBubbles'); if (bl) bl.innerHTML = '';
    GK.mode = 'story-match';
    GK.start({ fans: GK.people.fansFor ? GK.people.fansFor(o) : [], yourNum: 16, mode: o.n, minutes: o.minutes || 2, homeTeam: 'seirin', awayTeam: 'seirinB', homeRoster: home, awayRoster: away, homeDef: o.homeDef || GK.TEAMS.seirin, awayDef: o.awayDef || GK.TEAMS.seirinB, court: o.court, radar: S.radar, skipMatchups: true, seed: S.day * 1000 + Math.floor(S.t) });
  };
  ST.afterMatch = function (m, quit) {
    const S = ST.S, pm = S.pendingMatch || {}, P = GK.people;
    if (m && m.teams && !quit) {
      const win = m.teams[0].score > m.teams[1].score, u = m.user && m.user.st;
      S.stats.games++; if (win) S.stats.wins++;
      if (pm.kind === 'training') {
        S.stats.trainings++; S.flags.firstTraining = true;
      }
      P.afterGame(m, pm, win);
      if (GK.events) GK.events.afterMatch(m, pm);
    }
    S.pendingMatch = null;
    // back where you were, a little later
    if (pm.kind === 'training') S.t = Math.max(S.t, 19 * 60 + 30);
    else if (pm.kind === 'game') S.t = Math.max(S.t, 12 * 60 + 30);
    else S.t = Math.min(23 * 60, (pm.startDay === S.day ? pm.startT : S.t) + 35);
    GK.mode = 'story'; ST.on = true;
    $('#game').classList.add('school', 'story'); const hud = $('#storyHud'); if (hud) hud.style.display = ''; else buildHud();
    GK.music && GK.music.setMode('world');
    P.relocateAll(); ST.lastPer = ST.period(S.t, ST.wd(S.day));
    if (pm.kind === 'training') setTimeout(() => P.closingWords(m), 500);
    ST.save();
  };

  // ================================================================ you: moving around, doors, menus
  ST.portalCd = 0;
  function moveMe(dt) {
    const p = ST.me, I = GK.input, kb = I.kb();
    let sx = I.stick.x, sy = I.stick.y, mag = I.stick.mag;
    if (kb.mag) { sx = kb.x; sy = kb.y; mag = I.keys.shift ? 1 : 0.8; }
    const run = mag > 0.92, v = (run ? 6.2 : 3.4) * Math.min(1, mag / 0.8) * (GK.fight.hp() < 30 ? 0.7 : 1) * (ST.S.weather === 'rain' && WD.get(p.map).outdoor ? 0.92 : 1);
    const L = Math.hypot(sx, sy) || 1, tx = mag > 0.1 ? sx / L * v : 0, ty = mag > 0.1 ? sy / L * v : 0;
    p.vx += (tx - p.vx) * Math.min(1, dt * 12); p.vy += (ty - p.vy) * Math.min(1, dt * 12);
    const m = WD.get(p.map), R = 0.24;
    const free = (x, y) => !WD.solidAt(m, x - R, y) && !WD.solidAt(m, x + R, y) && !WD.solidAt(m, x, y - R * 0.6) && !WD.solidAt(m, x, y + R * 0.3);
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (free(nx, p.y)) p.x = nx; else p.vx = 0;
    if (free(p.x, ny)) p.y = ny; else p.vy = 0;
    p.speed = Math.hypot(p.vx, p.vy); if (p.speed > 0.3) p.face = Math.atan2(p.vy, p.vx);
    ST.stepSound(p, dt);
    p.anim += dt * (p.speed > 0.3 ? 3 + p.speed * 1.6 : 1.5);
    p.run = run && p.speed > 4.6;
    ST.portalCd = Math.max(0, ST.portalCd - dt);
    const pt = ST.portalCd <= 0 && WD.portalAt(p.map, p.x, p.y);
    if (pt) usePortal(pt);
    GK.people.bumps(p);
    ST.spot = WD.spotAt(p.map, p.x, p.y);
    ST.near = GK.people.nearest(p);
    ST.thing = ST.near ? null : thingNear(p);
  }
  function usePortal(pt) {
    const p = ST.me;
    ST.portalCd = 1.2;
    if (pt.menu === 'gate') return doorMenu('gate');
    if (pt.menu === 'home') return doorMenu('home');
    if (pt.back) { const [x, y] = WD.townDoor(p.map); return ST.travel('town', x, y); }
    if (pt.to && WD.DEFS[pt.to]) {
      const dest = WD.get(pt.to), at = pt.at || dest.entry || [dest.W / 2, dest.H - 2];
      if (pt.enter && pt.building && pt.building.kind === 'shop') GK.emit('sfx', 'door');
      return ST.travel(pt.to, at[0], at[1], { stairs: pt.stairs });
    }
  }
  function doorMenu(kind) {
    const p = ST.me, S = ST.S;
    // step back out of the doorway so it doesn't fire again
    const back = kind === 'gate' ? [48, 87] : [6.5, 11]; p.x = back[0]; p.y = back[1]; p.vx = p.vy = 0;
    GK.paused = true;
    const opts = kind === 'gate' ? [['home', '🏠 Go home', '20 min'], ['town', '🏙️ Go into town', 'the street outside'], ['stay', 'Stay at school', '']] : [['school', '🏫 Go to school', '20 min'], ['town', '🏙️ Go out into town', ''], ['stay', 'Stay in', '']];
    const card = GK.hud.modal(`<h2>${kind === 'gate' ? 'The front gate' : 'The front door'}</h2><p class="muted small">${esc(ST.when())}</p><div class="col">${opts.map(([k, l, s]) => `<button class="btn ${k === 'stay' ? 'ghost' : ''}" data-k="${k}">${l}${s ? ` <small>${s}</small>` : ''}</button>`).join('')}</div>`);
    card.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      GK.hud.close(); GK.paused = false; const k = b.dataset.k;
      if (k === 'stay') return;
      if (k === 'home') { S.t += 20; return ST.travel('home', 6.5, 10.6); }
      if (k === 'school') { S.t += 20; return ST.travel('1F', 48, 86); }
      if (k === 'town') { const at = kind === 'gate' ? [67, 184] : WD.get('town').portals.find((q) => q.to === 'home').out; return ST.travel('town', at[0], at[1]); }
    }));
  }
  ST.travel = function (map, x, y, o = {}) {
    const p = ST.me;
    const go = () => {
      const from = p.map; p.map = map; p.x = x; p.y = y; p.vx = p.vy = 0;
      GK.people.onMap(map, from);
      ST.spot = WD.spotAt(map, x, y);
      if (!o.quiet) GK.emit('toast', o.stairs ? '↕ ' + (WD.get(map).name) : '📍 ' + ST.spot, 1.8);
      ST.syncMe();
    };
    if (o.stairs || o.instant) { go(); GK.emit('sfx', 'land'); } else fade(go);
  };
  // things you can use with Ⓐ: your bed, the nurse's beds, vending machines, shop counters, the karaoke machine, courts
  function thingNear(p) {
    const m = WD.get(p.map);
    let best = null, bd = 1.5;
    for (const o of m.obj) {
      if (!(o.bed || o.vend || o.shop || o.karaoke || o.hoopgame || o.fridge || o.stall)) continue;
      const cx = GK.clamp(p.x, o.x, o.x + o.w), cy = GK.clamp(p.y, o.y, o.y + o.h), d = Math.hypot(cx - p.x, cy - p.y);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  const SHOP = {
    burger: [['💼 Work a shift (2 h)', 0, 0], ['🍔 Teriyaki burger', 400, 20], ['🥤 Vanilla shake', 250, 8], ['🍟 Fries', 200, 6], ['🍔×10 The Kagami special', 4000, 60]],
    konbini: [['💼 Night shift (2 h)', 0, 0], ['🍙 Onigiri', 150, 6], ['🥛 Milk', 120, 4], ['🍫 Snacks', 200, 5], ['🧃 Sports drink', 160, 7]],
    ramen: [['🍜 Shoyu ramen', 800, 30], ['🥟 Gyoza', 400, 10]],
    cafe: [['☕ Coffee', 380, 5], ['🍰 Cake', 520, 12]],
    sports: [['🏀 New ball', 3500, 0], ['👟 Shoes (look cool)', 12000, 0], ['🩹 Tape & ice', 600, 25]],
    karaoke: [['🎤 1 hour of karaoke', 800, 0]],
    canteen: [['🍛 Katsu curry', 450, 28], ['🍜 Kitsune udon', 320, 20], ['🍱 Set meal of the day', 500, 30], ['🍵 Free tea', 0, 2]],
    store: [['🥖 Yakisoba bread', 150, 12], ['🍈 Melon bread', 130, 9], ['🥛 Strawberry milk', 100, 4], ['🍙 Onigiri', 120, 6]],
  };
  function useThing(o) {
    const S = ST.S;
    if (o.bed && o.home) return sleepMenu();
    if (o.bed) { GK.emit('toast', 'You lie down for a bit… (+15 HP, 30 min)', 2.5); S.t += 30; GK.fight.heal(15); return; }
    if (o.fridge) { GK.emit('toast', 'You grab something from the fridge. (+8 HP)', 2); GK.fight.heal(8); S.t += 5; return; }
    if (o.vend) { if (S.money < 150) return GK.emit('toast', 'Not enough money (¥150)'); S.money -= 150; GK.fight.heal(5); GK.emit('sfx', 'catch'); GK.emit('toast', `🥤 ¥150 — a cold drink. ¥${S.money} left`, 2.2); return; }
    if (o.hoopgame) { if (S.money < 100) return GK.emit('toast', 'Not enough money (¥100)'); S.money -= 100; GK.mini.run('react', { title: 'Arcade hoops', sub: 'Shoot on green — ¥100', secs: 30 }, (f) => { GK.emit('toast', f > 0.7 ? '🏆 New high score! The kids behind you clap.' : 'Not bad.', 2.5); if (f > 0.7) GK.people.witnessHere(`${S.name} crushed the arcade basketball machine`); }); return; }
    if (o.karaoke) return GK.people.karaoke();
    if (o.stall) return GK.events.stall(o);
    if (o.shop && GK.events && GK.events.onShop(o)) return;
    if (o.shop) {
      const list = SHOP[o.shop] || []; GK.paused = true;
      const card = GK.hud.modal(`<h2>${esc(WD.get(ST.me.map).name)}</h2><p class="muted small">You have ¥${S.money}</p><div class="col">${list.map(([n, c, hp], i) => `<button class="btn ghost" data-i="${i}">${esc(n)} <small>¥${c}</small></button>`).join('')}<button class="btn" data-back id="shOk">Done</button></div>`);
      card.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
        const [n, c, hp] = list[+b.dataset.i];
        if (n.startsWith('💼')) { // a part-time job: a quick shift (the rhythm game), paid by how well it went
          const night = o.shop === 'konbini'; if ((night && S.t < 20 * 60 && S.t > 6 * 60) || (!night && (S.t < 11 * 60 || S.t > 21 * 60))) return GK.emit('toast', night ? 'Night shifts start at 20:00' : 'Shifts run 11:00–21:00', 2.4);
          GK.hud.close();
          GK.mini.run(night ? 'react' : 'rhythm', { title: night ? 'Konbini night shift' : 'Maji Burger shift', sub: night ? 'Scan on green — the drunk salarymen are watching' : 'Flip, wrap, serve — stay on the beat', secs: 40 }, (f) => {
            const pay = Math.round((night ? 2000 : 1800) + f * 1400); S.money += pay; S.t += 120; GK.trophies && GK.trophies.unlock('worker');
            GK.emit('toast', `💴 Shift done: +¥${pay}${f > 0.8 ? ' — the manager loves you' : ''}`, 3); if (f < 0.3) GK.people.witnessHere(`${S.name} messed up an entire shift at ${night ? 'the konbini' : 'Maji Burger'}`);
            GK.paused = false; ST.save();
          });
          return;
        }
        if (S.money < c) return GK.emit('toast', 'Not enough money');
        S.money -= c; if (hp) GK.fight.heal(hp); if (c > 0) GK.emit('sfx', 'cash'); S.t += o.shop === 'ramen' ? 25 : 8; S.inv.push(n); if (S.inv.length > 30) S.inv.shift();
        GK.emit('sfx', 'catch'); GK.emit('toast', `${n} — ¥${c}`, 2); card.querySelector('.muted').textContent = `You have ¥${S.money}`;
        if (o.shop === 'karaoke') { GK.hud.close(); GK.paused = false; GK.people.karaoke(); }
      }));
      card.querySelector('#shOk').onclick = () => { GK.hud.close(); GK.paused = false; };
    }
  }
  function sleepMenu() {
    const S = ST.S; GK.paused = true;
    const night = S.t >= 20 * 60 || S.t < 5 * 60;
    const card = GK.hud.modal(`<h2>🛏 Your bed</h2><p class="muted small">${esc(ST.when())}</p><div class="col">${night ? '<button class="btn" data-k="night">Sleep until morning</button>' : ''}<button class="btn ${night ? 'ghost' : ''}" data-k="nap">Nap for an hour</button><button class="btn ghost" data-k="no">Not now</button></div>`);
    card.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      GK.hud.close(); GK.paused = false; const k = b.dataset.k; if (k === 'no') return;
      if (k === 'nap') { fade(() => { S.t += 60; GK.fight.heal(20); }); return; }
      fade(() => { if (S.t >= 5 * 60) S.day++; S.t = 7 * 60; GK.fight.setHp(100); GK.people.newDay(); GK.people.onMap('home'); ST.save(); GK.emit('toast', `☀️ ${WEEK[ST.wd(S.day)]}, day ${S.day}`, 3); });
    }));
  }

  // ================================================================ the HUD (Mirehollow-style: info pills on the left, the phone & co. on the right)
  function buildHud() {
    let hud = $('#storyHud'); if (hud) hud.remove();
    hud = h(`<div id="storyHud">
      <div class="sTop"><div class="sl"><div class="pill clock"><b id="sTime"></b><small id="sDay"></small></div><div class="pill place" id="sPlace"></div><div class="pill hp" id="sHp"></div></div>
        <div class="sr"><div class="pill" id="sMoney"></div><button class="hb" id="sPhone" title="Phone">📱<em class="phBadge"></em></button><button class="hb" id="sJournal" title="Journal">📖</button><button class="hb" id="sLog" title="Chat log">💬</button><button class="hb" id="sMenu" title="Menu">⚙️</button></div></div>
      <div id="sWho"></div><div id="sGoal"></div>
      <button id="sA"><span class="dot">A</span><span id="sAL"></span></button></div>`);
    $('#game').appendChild(hud);
    if (!$('#storyBubbles')) $('#game').appendChild(h('<div id="storyBubbles"></div>'));
    hud.querySelector('#sPhone').onclick = () => GK.phone.open();
    hud.querySelector('#sJournal').onclick = () => GK.people.journal();
    hud.querySelector('#sLog').onclick = () => GK.chat.openLog(true);
    hud.querySelector('#sMenu').onclick = () => ST.menu();
    // Ⓐ: tap = talk / use; hold = say something to everyone around (or act)
    const A = hud.querySelector('#sA'); let t0 = 0, held = null;
    A.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); t0 = performance.now(); clearTimeout(held); held = setTimeout(() => { held = null; GK.people.shout(); }, 550); };
    A.onpointerup = (e) => { e.preventDefault(); e.stopPropagation(); if (held) { clearTimeout(held); held = null; ST.pressA(); } };
    A.onpointerleave = () => { if (held) { clearTimeout(held); held = null; } };
    GK.phone.updateBadge();
  }
  ST.pressA = function () {
    if (GK.paused || GK.chat.active) return;
    if (ST.near && GK.events && GK.events.onTalk(ST.near)) return;
    if (ST.near) return GK.people.talkTo(ST.near);
    if (ST.thing) return useThing(ST.thing);
    const sp = WD.spotObj(ST.me.map, ST.me.x, ST.me.y);
    if (sp && sp.type === 'court') return GK.people.courtMenu(sp);
  };
  function hudFrame() {
    const t = $('#sTime'); if (!t) return;
    const S = ST.S;
    t.textContent = ST.clock(S.t); $('#sDay').textContent = `${WEEK[ST.wd(S.day)].slice(0, 3)} · day ${S.day}`; $('#sPlace').textContent = ST.spot || '';
    const hp = GK.fight.hp(); $('#sHp').textContent = `❤️ ${hp}`; $('#sHp').classList.toggle('low', hp < 40);
    $('#sMoney').textContent = `¥${S.money}`;
    const sp = !ST.near && !ST.thing && WD.spotObj(ST.me.map, ST.me.x, ST.me.y);
    const label = ST.near ? 'TALK' : ST.thing ? (ST.thing.stall ? 'STALL' : ST.thing.bed ? (ST.thing.home ? 'SLEEP' : 'REST') : ST.thing.vend ? 'DRINK' : ST.thing.karaoke ? 'SING' : ST.thing.hoopgame ? 'PLAY' : ST.thing.fridge ? 'EAT' : 'BUY') : sp && sp.type === 'court' ? 'COURT' : 'SAY';
    $('#sAL').textContent = label; $('#sA').classList.toggle('dim', label === 'SAY');
    const w = $('#sWho'); w.textContent = ST.near ? GK.people.label(ST.near) : '';
    const g = $('#sGoal'); g.textContent = goalText(); g.classList.toggle('on', !!g.textContent);
  }
  function goalText() {
    const S = ST.S, wd = ST.wd(S.day), d = S.done[S.day] || {}, per = ST.period(S.t, wd);
    if (wd < 5 && per === 'class' && !d.am && S.t < 12 * 60) return `📚 Class ${ST.YOUR_CLASS} (1F)`;
    if (wd < 5 && S.t >= 15 * 60 && S.t < 19 * 60 && !d.train) return ST.practiceGoal();
    if (wd === 6 && S.t >= 9 * 60 + 30 && S.t < 12 * 60 + 30 && !d.game) return '🏀 Practice game — the gym';
    if (S.t >= 23 * 60 || S.t < 6 * 60) return '🛏 It\'s late — go home and sleep';
    return '';
  }
  ST.menu = function () {
    GK.paused = true;
    const S = ST.S, R = S.radar;
    const tl = (k, ic, label) => `<button class="tic" id="${k}"><i>${ic}</i><span>${label}</span></button>`;
    const card = GK.hud.modal(`<h2>Story · slot ${S.slot}</h2><p class="muted small smeta">${esc(ST.when())} · ¥${S.money} · rep ${Math.round(GK.rep.score())}</p>
      <div class="sradar"><canvas width="300" height="300" style="width:150px;height:150px"></canvas></div>
      <button class="btn big" id="smRes">Resume ▶</button>
      <div class="ticons pgr">${tl('smChar', '👤', 'You')}${tl('smSP', '🖼', 'Portraits')}${tl('smMus', GK.settings.sound ? '🔊' : '🔇', 'Sound')}${tl('smAI', '🤖', 'AI')}${tl('smSave', '💾', 'Save')}${tl('smHelp', '🎮', 'Controls')}</div>
      <button class="lnk" id="smQuit">Save & quit to title</button>`, 'pausec smenu');
    const cv = card.querySelector('canvas'), x = cv.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); GK.hud.drawRadar({ getContext: () => x, width: 150, height: 150 }, R, '#c8202c');
    card.querySelector('#smRes').onclick = () => { GK.hud.close(); GK.paused = false; };
    card.querySelector('#smChar').onclick = () => GK.hud.customize(ST.menu);
    card.querySelector('#smSP').onclick = () => GK.studentPortraits(ST.menu);
    card.querySelector('#smMus').onclick = () => GK.hud.music ? GK.hud.music(ST.menu) : null;
    card.querySelector('#smAI').onclick = () => GK.hud.aiSettings ? GK.hud.aiSettings(ST.menu) : null;
    card.querySelector('#smSave').onclick = () => { ST.syncMe(); ST.save(); GK.hud.saves ? GK.hud.saves(ST.menu) : GK.emit('toast', 'Saved'); };
    card.querySelector('#smHelp').onclick = () => GK.hud.help(ST.menu, 'story');
    card.querySelector('#smQuit').onclick = () => { GK.hud.close(); GK.paused = false; GK.hud.title(); };
  };

  // ================================================================ rendering
  const viewOf = (face) => { const c = Math.cos(face), s = Math.sin(face); if (Math.abs(c) > 0.72) return { view: 'side', flip: c > 0 }; return { view: s > 0 ? 'front' : 'back', flip: false }; };
  ST.viewOf = viewOf;
  function myLook() {
    const L = GK.myLook(), S = ST.S;
    const o = { skin: L.skin, hair: L.hair, hairStyle: L.hairStyle, eye: L.eye, glasses: L.glasses, band: L.band, fem: L.gender === 'f' || !!L.fem, outfit: L.gender === 'f' ? 'sailor' : 'gakuran', h: L.h || 178, bulk: GK.bulkOf(S.radar.physical, L.h || 178) };
    if (ST.me.map === 'gym' || ST.me.map === 'home') Object.assign(o, { outfit: null, jersey: '#f4f2ec', trim: '#1a1a1e', shorts: '#f0eee8', num: '#c8202c', n: '' });
    SP.lookKey(o); return o;
  }
  function render() {
    const scr = GK.render.screen(), x = scr.ctx, BW = scr.w, BH = scr.h;
    scr.cv.style.transform = '';
    const p = ST.me, m = WD.get(p.map);
    const cx = GK.clamp(p.x * PS - BW / 2, -40, m.W * PS - BW + 40), cy = GK.clamp(p.y * PS - BH * 0.46, -60, m.H * PS - BH * 0.62);
    x.fillStyle = p.map === 'roof' ? '#6a8ab8' : '#16181e'; x.fillRect(0, 0, BW, BH);
    WD.draw(x, m, cx, cy, BW, BH);
    WD.traffic.draw(x, m, cx, cy, BW, BH, nightK());
    const vis = (X, Y) => X > cx - 40 && X < cx + BW + 40 && Y > cy - 40 && Y < cy + BH + 70;
    // people, you, trees and lamps — sorted by depth
    const items = [];
    for (const q of GK.people.onThisMap()) if (vis(q.x * PS, q.y * PS)) items.push({ y: q.y, q });
    if (!p.look || p.lookMap !== p.map || ST.lookDirty) { p.look = myLook(); p.lookMap = p.map; ST.lookDirty = false; }
    items.push({ y: p.y, q: p, me: true });
    for (const o of m.obj) if (WD.isLive(o) && vis(o.x * PS, o.y * PS)) items.push({ y: o.y + 0.9, live: o });
    items.sort((a, b) => a.y - b.y);
    const bub = [], night = nightK(), rainy = m.outdoor && GK.events && GK.events.rain();
    for (const it of items) {
      if (it.live) { WD.drawLive(x, it.live, Math.round(it.live.x * PS - cx), Math.round(it.live.y * PS - cy), night > 0.3); continue; }
      const q = it.q, X = Math.round(q.x * PS - cx), Y = Math.round(q.y * PS - cy);
      if (q.dog) { drawDog(x, q, X, Y); if (q.bub && q.bubT > 0) bub.push({ q, X, Y: Y - 14 }); continue; }
      const look = it.me ? p.look : GK.people.lookNow(q);
      if (!q._cv) q._cv = SP.mk(SP.CW, SP.CH)[0];
      const vw = viewOf(q.face), pose = q.pose || (q.speed > 0.3 ? 'run' : q.sit ? 'idle' : 'idle');
      const rig = SP.compose(q._cv, look, { view: vw.view, pose, t: performance.now() / 1000 + (q.x || 0), phase: q.anim * Math.PI / 2.4, stride: GK.clamp(q.speed / 3, 0, 1) });
      const hs = 1 + ((look.h || 175) - 175) / 420;
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(X, Y, 6, 2.4, 0, 0, Math.PI * 2); x.fill();
      x.save(); x.translate(X, Y); if (q.ghostA != null) x.globalAlpha = q.ghostA; x.scale((vw.flip ? -1 : 1) * hs, hs); x.drawImage(q._cv, -SP.FX, -SP.FY);
      if (q.flashT > 0) { q.flashT -= 1 / 60; x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, q.flashT * 3); x.drawImage(q._cv, -SP.FX, -SP.FY); x.drawImage(q._cv, -SP.FX, -SP.FY); }
      x.restore();
      const top = Y + Math.round(rig.top * hs);
      if (it.me) { x.fillStyle = '#ffd84a'; x.fillRect(X - 2, top - 4, 5, 1); x.fillRect(X - 1, top - 3, 3, 1); x.fillRect(X, top - 2, 1, 1); }
      else {
        if (q === ST.near) { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.ellipse(X + 0.5, Y + 0.5, 8, 3.4, 0, 0, Math.PI * 2); x.stroke(); }
        const st = GK.people.st(q.id);
        if (st && st.met) { x.fillStyle = GK.people.bondColor(st.bond); x.fillRect(X - 1, top - 4, 3, 3); }
        if (q.follow) { x.fillStyle = '#7cff8a'; x.fillRect(X - 3, top - 7, 7, 1); }
      }
      if (q.evMark) { x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillStyle = '#16161c'; x.fillText(q.evMark, X + 1, top - 3 + Math.sin(performance.now() / 180) * 1.5); x.fillStyle = q.evMark === '❗' ? '#ffd84a' : '#ffffff'; x.fillText(q.evMark, X, top - 4 + Math.sin(performance.now() / 180) * 1.5); }
      if (rainy && !q.inTalk) { const uc = it.me ? '#2a6ae8' : ['#c8202c', '#2a2a30', '#f4f4f4', '#3aa86a', '#e8b830', '#7a3a9a'][(q.id || 'x').length % 6]; x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.ellipse(X + 1, top - 1, 9, 4, 0, Math.PI, 0); x.fill(); x.fillStyle = uc; x.beginPath(); x.ellipse(X, top - 2, 9, 4.2, 0, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(X - 5, top - 5, 4, 1); x.fillStyle = '#3a3a40'; x.fillRect(X, top - 2, 1, 7); }
      if (q.bub && q.bubT > 0) bub.push({ q, X, Y: top - 6 });
      if (!it.me && q.state === 'idle' && !q.sit && !q.inTalk && !q.laps && /court|Court/.test(q.spotName || '') && (q.baller || q.kind === 'seirin' || q.kind === 'rival' || q.kind === 'star' || q.role === 'street baller')) {
        const tt = performance.now() / 1000 * 3.2 + (q.anim || 0), bz = Math.abs(Math.sin(tt)) * 9, bx = X + (vw.flip ? -6 : 6);
        x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(bx - 2, Y - 1, 4, 1); x.fillStyle = '#e8702a'; x.beginPath(); x.arc(bx, Y - 3 - bz, 2.6, 0, 7); x.fill(); x.fillStyle = '#7a3010'; x.fillRect(bx - 2, Y - 3 - bz, 4, 0.8);
      } else if (!it.me && q.state === 'idle' && !q.sit && !q.inTalk && q.club && q.spotName && ((q.club === 'tennis' && /Tennis/.test(q.spotName)) || ((q.club === 'soccer' || q.club === 'baseball') && /Sports field/.test(q.spotName)))) {
        const tt = performance.now() / 1000 * 2.4 + (q.anim || 0), f = vw.flip ? -1 : 1;
        if (q.club === 'tennis') { x.strokeStyle = '#2a2a30'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + f * 3, Y - 10); x.lineTo(X + f * 6, Y - 14); x.stroke(); x.strokeStyle = '#c8202c'; x.beginPath(); x.ellipse(X + f * 7.5, Y - 16, 2.2, 3, 0.4 * f, 0, 7); x.stroke(); const k = (Math.sin(tt) + 1) / 2; x.fillStyle = '#d8f040'; x.beginPath(); x.arc(X + f * (8 + k * 10), Y - 14 - Math.sin(k * Math.PI) * 8, 1.6, 0, 7); x.fill(); }
        else if (q.club === 'soccer') { const k = Math.sin(tt * 1.6); x.fillStyle = '#f4f4f4'; x.beginPath(); x.arc(X + f * (4 + k * 2), Y - 2 - Math.abs(Math.sin(tt * 3.2)) * 6, 2.4, 0, 7); x.fill(); x.fillStyle = '#1a1a1a'; x.fillRect(X + f * (4 + k * 2) - 1, Y - 3 - Math.abs(Math.sin(tt * 3.2)) * 6, 2, 2); }
        else { const k = Math.abs(Math.sin(tt)); x.fillStyle = '#f4f4f4'; x.beginPath(); x.arc(X + f * 4, Y - 16 - k * 12, 1.6, 0, 7); x.fill(); x.fillStyle = '#8a5a30'; x.fillRect(X + f * 3, Y - 13, 3, 3); }
      }
    }
    WD.overlay(x, m, cx, cy, BW, BH);
    if (GK.events) { GK.events.draw(x, m, cx, cy); GK.events.drawRain(x, m, BW, BH); }
    // light: late afternoon goes orange, evening goes dark (lamps glow in town)
    if (m.outdoor) {
      const t = ST.S.t;
      if (t > 16 * 60 + 30 && t < 18 * 60 + 30) { const k = GK.clamp((t - 16.5 * 60) / 120, 0, 1); x.fillStyle = `rgba(255,${Math.round(140 - k * 60)},${Math.round(60 + k * 30)},${0.08 + k * 0.14})`; x.fillRect(0, 0, BW, BH); }
      if (night > 0) {
        x.fillStyle = `rgba(10,14,40,${0.62 * night})`; x.fillRect(0, 0, BW, BH);
        x.globalCompositeOperation = 'lighter';
        for (const o of m.obj) if (o.type === 'lamp' && vis(o.x * PS, o.y * PS)) { const X = o.x * PS - cx + 3, Y = o.y * PS - cy - 6; const g = x.createRadialGradient(X, Y + 10, 2, X, Y + 10, 46); g.addColorStop(0, `rgba(255,220,140,${0.28 * night})`); g.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = g; x.fillRect(X - 46, Y - 36, 92, 92); }
        for (const bd of m.buildings) if (bd.kanban && vis((bd.x0 + bd.x1) / 2 * PS, bd.y1 * PS)) { const X = (bd.kanban.side ? bd.x1 * PS - 7 : bd.x0 * PS + 8) - cx, Y = bd.y1 * PS - cy - 40; const g = x.createRadialGradient(X, Y, 2, X, Y, 34); g.addColorStop(0, hexA(bd.kanban.col, 0.42 * night)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - 34, Y - 34, 68, 68); }
        for (const bd of m.buildings) if (bd.kind === 'shop' && vis(bd.x0 * PS, bd.y1 * PS)) { const X = (bd.x0 + bd.x1) / 2 * PS - cx, Y = bd.y1 * PS - cy; const g = x.createRadialGradient(X, Y, 4, X, Y, 70); g.addColorStop(0, `rgba(255,240,200,${0.22 * night})`); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(X - 70, Y - 70, 140, 140); }
        x.globalCompositeOperation = 'source-over';
      }
      if (GK.events) GK.events.sky(x, m, BW, BH);
    }
    // speech bubbles (DOM)
    const layer = $('#storyBubbles'); if (layer) {
      const kx = GK.render.sx, ky = GK.render.sy;
      layer.innerHTML = bub.slice(0, 8).map((b) => `<div class="sbub ${b.q.tone || ''}" style="transform:translate(${Math.round(b.X * kx)}px,${Math.round(b.Y * ky)}px) translate(-50%,-100%)">${esc(b.q.bub)}</div>`).join('');
    }
    hudFrame();
  }
  const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const nightK = () => { const t = ST.S.t; return t >= 18 * 60 + 30 ? GK.clamp((t - 18.5 * 60) / 90, 0, 1) : t < 5 * 60 + 30 ? 1 : t < 6 * 60 + 30 ? 1 - (t - 5.5 * 60) / 60 : 0; };
  // Nigō: a husky puppy (blue eyes, of course)
  function drawDog(x, q, X, Y) {
    const f = Math.cos(q.face) > 0 ? 1 : -1, bob = q.speed > 0.2 ? Math.round(Math.sin(q.anim * 3)) : 0, tail = Math.sin(performance.now() / 120) * 1.5;
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.ellipse(X, Y, 5, 2, 0, 0, 7); x.fill();
    x.save(); x.translate(X, Y + bob); x.scale(f, 1);
    x.fillStyle = '#2a2a32'; x.fillRect(-5, -7, 9, 4); x.fillStyle = '#f0f0f4'; x.fillRect(-5, -4, 9, 2);
    x.fillStyle = '#2a2a32'; x.fillRect(-4, -2, 1, 2); x.fillRect(2, -2, 1, 2); x.fillRect(-2, -2, 1, 2); x.fillRect(0, -2, 1, 2);
    x.fillStyle = '#2a2a32'; x.fillRect(3, -11, 5, 5); x.fillStyle = '#f0f0f4'; x.fillRect(5, -9, 3, 3); x.fillStyle = '#2a2a32'; x.fillRect(3, -12, 1, 1); x.fillRect(6, -12, 1, 1);
    x.fillStyle = '#7ab8e8'; x.fillRect(5, -9, 1, 1); x.fillStyle = '#151515'; x.fillRect(7, -7, 1, 1);
    x.fillStyle = '#2a2a32'; x.fillRect(-7, -9 + Math.round(tail), 2, 3);
    x.restore();
  }
})(window.GK);
