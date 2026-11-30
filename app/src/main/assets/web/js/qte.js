// Gakusei — DUELS and QUICK-TIME moments.
// DUEL (10%): you dribbling into a set defender, or you in your stance on a dribbler. The game freezes and it plays
//   like a Mirehollow dialog: his big portrait, maybe a line (or silence), you can write anything back — or just hit GO.
//   GO starts a minigame against him: MEMORY, MENTAL MATH, LIGHT PADS, STROOP or TAP CIRCLES (his strength = his speed).
//   Defender wins → he takes the ball, the handler is stunned. Handler wins → the defender is stunned and the handler
//   gets a burst (0.5 s faster on everything).
// SLIDER (timing): a bar sweeps across — tap when it's in the zone. Used for:
//   · steals (10% of your steals on a vulnerable dribbler, up to 60% with max defence — and when they try it on you)
//   · rebounds (10% when you go up in traffic; more opponents & better rebounders = harder, teammates make it easier)
//   · blocks (when you go up to block a shot, or someone goes up to block yours)
'use strict';
(function (GK) {
  const Q = (GK.qte = { active: false, cd: 6, engaged: null });
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  const after = (ms, f) => setTimeout(f, ms);
  const portrait = (p) => GK.talk.portraitURL(p.look, p.d);
  const shake = (n = 1) => { const el = $('#qte'); el.classList.remove('shk', 'shk2'); void el.offsetWidth; el.classList.add(n > 1 ? 'shk2' : 'shk'); };
  const flash = (col) => { const f = $('#qte .qflash'); if (!f) return; f.style.background = col; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };
  const live = (m) => m && !m.autoplay && !GK.simulating && m.phase === 'live' && !Q.active && !(GK.talk && GK.talk.open);
  const sk01 = (v) => GK.clamp((GK.sk(v) - 0.67) / 1.37, 0, 1); // a stat as 0 (poor) … 1 (elite)

  // ---------------------------------------------------------------- when does a duel happen?
  Q.check = function (m, dt) {
    Q.cd = Math.max(0, Q.cd - dt);
    const u = m.user; if (!u || u.benched || !live(m)) return;
    let opp = null, role = null;
    if (u.hasBall && u.dribbling) { opp = m.players.find((o) => o.team !== u.team && !o.benched && o.in.stance && o.state === 'free' && GK.dist(o, u) < 1.4); role = 'attack'; }
    else if (u.in.stance && !u.hasBall) { const hb = m.ball.holder; if (hb && hb.team !== u.team && hb.dribbling && GK.dist(u, hb) < 1.4) { opp = hb; role = 'defend'; } }
    const key = opp ? opp.id : null;
    if (key === Q.engaged) return;
    Q.engaged = key;
    if (opp && Q.cd <= 0 && Math.random() < 0.1) Q.start(m, u, opp, role);
  };

  // ---------------------------------------------------------------- the duel dialog
  const CANNED = {
    open: { attack: ['What you think you gonna do?', 'Try me.', 'You\'re not getting past me.', 'Too slow.', 'Come on then.', 'I\'ve seen your moves.'], defend: ['Out of my way.', 'You can\'t guard me.', 'Watch closely.', 'Step aside.', 'Pathetic.'] },
    reply: {
      hothead: ['HAH? Say that again!', 'Shut up and play!', 'You talk too much.', 'I\'ll make you eat those words.'],
      cold: ['…', 'Whatever.', 'Are you done?', 'Boring.'],
      captain: ['Talk is cheap. Show me.', 'We\'ll see.', 'Let\'s go then.'],
      rookie: ['W-we\'ll see!', 'I won\'t lose!', 'Eh?!'],
      giant: ['…mm.', 'Okay.', 'Please don\'t.'],
      quiet: ['…', '*stares*', 'Mm.'],
      bot: ['Heh.', 'Sure.', 'Bring it.', '…', 'Big words.'],
    },
  };
  const persona = (p) => { const b = p.brain || {}; return `${p.d.pos} basketball player for ${p.team.def.name}; ${p.d.preset || 'average'} type; ego ${(b.ego || 0.5).toFixed(1)}, temper ${(b.temper || 0.5).toFixed(1)}, composure ${(b.composure || 0.5).toFixed(1)}; play styles: ${(p.d.styles || []).join(', ') || 'none'}`; };
  Q.start = function (m, u, opp, role) {
    Q.active = true; GK.freeze = true; Q.cd = 14; GK.cine('duel', opp);
    GK.memo('DUEL', u, opp); GK.emit('sfx', 'whistle');
    const s = GK.clamp(((role === 'attack' ? (sk01(opp.rating('perD')) + sk01(opp.rating('steal'))) : (sk01(opp.rating('handle')) + sk01(opp.rating('speed')))) / 2) * 1.15, 0, 1);
    const hist = [];
    const sc = `${m.teams[0].score}-${m.teams[1].score}`, clock = GK.fmtClock(m.clock);
    const situation = `A one-on-one duel mid-game (${role === 'attack' ? 'you are guarding the player, who has the ball' : 'you have the ball and the player is guarding you'}). Score ${m.teams[1 - opp.team.i] === m.teams[0] ? sc : sc}, ${clock} left. The player may trash talk you.`;
    const opening = Math.random() < 0.4 ? null : GK.pick(CANNED.open[role]);
    const ctl = GK.talk.show({
      name: nm(opp), sub: `#${opp.d.num} · ${opp.team.def.short} · ${'★'.repeat(1 + Math.round(s * 4))}`, look: opp.look, d: opp.d, freeze: false,
      lines: opening ? [{ who: 'them', text: opening }] : [],
      placeholder: 'Talk to him… or just hit GO',
      onSend: async (text) => {
        hist.push({ who: 'You', text });
        if (GK.llm.on('aiDuels')) { const r = await GK.llm.say({ who: nm(opp), persona: persona(opp), situation, history: hist, maxWords: 18 }); if (r !== undefined) { if (r) hist.push({ who: nm(opp), text: r }); return r; } }
        const pool = CANNED.reply[opp.d.lines || 'bot'] || CANNED.reply.bot; return Math.random() < 0.25 ? null : GK.pick(pool);
      },
      buttons: [{ label: 'GO ▶', cls: 'go', fn: (c) => { c.close(); minigame(m, u, opp, role, s); } }],
    });
    if (opening) hist.push({ who: nm(opp), text: opening });
    Q.ctl = ctl;
  };
  function minigame(m, u, opp, role, s) {
    const el = $('#qte');
    const tok = Q.tok = (Q.tok || 0) + 1;
    el.innerHTML = `<div class="qbg"></div><div class="qlines"></div><div class="qflash"></div>
      <div class="qtop"><div class="qp me"><img src="${portrait(u)}"><b>${GK.esc(nm(u))}</b></div><div class="qvs">VS</div><div class="qp op"><img src="${portrait(opp)}"><b>${GK.esc(nm(opp))}</b><small>${'★'.repeat(1 + Math.round(s * 4))}</small></div></div>
      <div class="qgame"></div>`;
    el.className = 'on in fight';
    const games = [memory, calc, pads, stroop, taps];
    const g = Q.force != null ? games[Q.force] : GK.pick(games), area = $('#qte .qgame');
    flash('rgba(255,255,255,0.8)'); shake(2); GK.emit('sfx', 'block');
    area.innerHTML = `<div class="qtitle">${g.title}</div><div class="qhint">${g.hint}</div><div class="qbars"><div class="qbar me"><i></i></div><div class="qbar op"><i></i></div></div><div class="qbox"></div>`;
    after(550, () => { if (tok === Q.tok) g(area.querySelector('.qbox'), s, area, (win) => { if (tok === Q.tok) finish(m, u, opp, role, win); }); });
  }
  // the result — the winner really gets what he won
  function finish(m, u, opp, role, win) {
    const el = $('#qte');
    el.classList.add(win ? 'won' : 'lost');
    el.appendChild(h(`<div class="qres ${win ? 'w' : 'l'}">${win ? 'YOU WIN THE DUEL' : 'YOU LOSE THE DUEL'}</div>`));
    flash(win ? 'rgba(120,255,160,0.6)' : 'rgba(255,80,60,0.6)'); shake(2); GK.emit('sfx', win ? 'steal' : 'block');
    GK.memo(win ? 'DW' : 'DL', u, opp);
    after(850, () => {
      el.className = ''; el.innerHTML = ''; Q.active = false; GK.freeze = false; Q.engaged = opp.id;
      const handler = role === 'attack' ? u : opp, defender = role === 'attack' ? opp : u;
      const W = win ? u : opp, L = win ? opp : u;
      stun(L);
      if (W === defender && m.ball.holder === handler) { // the defender won: he takes it
        defender.st.stl++; handler.st.tov++; GK.zoneEvent(handler, 'tov'); GK.zoneEvent(defender, 'steal');
        m.ball.give(defender, 'steal'); m.ref.log(`${nm(defender)} takes it from ${nm(handler)} (duel)`);
        GK.emit('banner', { text: 'STOLEN!', sub: `${nm(defender)} won the duel`, kind: 'big' });
      } else { // the handler won: a burst out of it
        W.boostT = Math.max(W.boostT, 0.5); W.invulnT = Math.max(W.invulnT, 0.5);
        GK.emit('banner', { text: 'BLOWN BY', sub: `${nm(W)} won the duel`, kind: 'big' });
      }
      W.addAdren(10); W.breath2(2); L.breath2(-2);
      GK.emit('kick', 1.4); GK.cine(W.hasBall ? 'steal' : 'perfect', W);
    });
  }
  const stun = (p) => { p.stagger(0.8, 0); p.offT = Math.max(p.offT, 0.9); p.vx *= 0.1; p.vy *= 0.1; };

  // ---------------------------------------------------------------- the timing slider
  // diff 0..1: faster sweep, smaller zone. cb(hit: boolean)
  Q.slider = function ({ title, sub, diff, col }, cb) {
    Q.active = true; GK.freeze = true;
    const el = $('#qte'), tok = Q.tok = (Q.tok || 0) + 1;
    const zw = GK.clamp(0.24 - diff * 0.14, 0.07, 0.24), z0 = GK.rand(0.15, 0.85 - zw), speed = 1.1 + diff * 1.4;
    el.innerHTML = `<div class="qbg sl"></div><div class="qflash"></div><div class="qsl"><div class="qslT">${GK.esc(title)}</div><div class="qslS">${GK.esc(sub || 'TAP when the bar is in the zone')}</div>
      <div class="qslBar"><i class="z" style="left:${z0 * 100}%;width:${zw * 100}%;--c:${col || '#7cff8a'}"></i><b class="k"></b></div></div>`;
    el.className = 'on in slider';
    const knob = el.querySelector('.k'), t0 = performance.now(), limit = 2 / speed + 0.1;
    let done = false;
    const pos = () => { const t = (performance.now() - t0) / 1000, ph = (t * speed) % 2; return ph < 1 ? ph : 2 - ph; };
    const end = (hit) => {
      if (done || tok !== Q.tok) return; done = true;
      el.classList.add(hit ? 'won' : 'lost'); flash(hit ? 'rgba(120,255,160,0.55)' : 'rgba(255,80,60,0.55)'); shake(2);
      GK.emit('sfx', hit ? 'steal' : 'block');
      after(380, () => { el.className = ''; el.innerHTML = ''; Q.active = false; GK.freeze = false; cb(hit); });
    };
    const tick = () => { if (done) return; const p = pos(); knob.style.left = (p * 100) + '%'; if ((performance.now() - t0) / 1000 > limit) end(false); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    el.onpointerdown = (e) => { e.preventDefault(); const p = pos(); end(p >= z0 && p <= z0 + zw); };
  };
  const npcHits = (v) => Math.random() < 0.3 + sk01(v) * 0.45;

  // steals: you on a vulnerable dribbler, or someone on you
  Q.stealCheck = function (m, p, hb) {
    if (!live(m) || !(p.user || hb.user) || !hb.dribbling || hb.invulnT > 0) return false;
    const chance = 0.1 + 0.5 * sk01(p.radar.defence);
    if (Math.random() > chance) return false;
    const youSteal = p.user, other = youSteal ? hb : p;
    const diff = youSteal ? sk01(hb.rating('handle')) : sk01(p.rating('steal'));
    Q.slider({ title: youSteal ? 'STEAL!' : 'PROTECT IT!', sub: youSteal ? `${nm(hb)} is open — time it` : `${nm(p)} reaches — time your handle`, diff, col: youSteal ? '#7cff8a' : '#5ab8ff' }, (hit) => {
      const oHit = npcHits(youSteal ? hb.rating('handle') : p.rating('steal'));
      const stealHit = youSteal ? hit : oHit, handHit = youSteal ? oHit : hit;
      let out = stealHit && handHit ? (Math.random() < GK.sk(p.rating('steal')) / (GK.sk(p.rating('steal')) + GK.sk(hb.rating('handle'))) ? 'steal' : 'stun') : stealHit ? 'steal' : handHit ? 'stun' : 'push';
      if (m.ball.holder !== hb) return;
      m.ref.stealRoll(p, hb, true, true, out);
    });
    return true;
  };
  // rebounds in traffic
  Q.reboundCheck = function (m, best) {
    const u = m.user, ball = m.ball; if (!live(m) || !u || u.benched || Math.random() > 0.1) return false;
    if (Math.hypot(u.x - ball.x, u.y - ball.y) > 2.2) return false;
    const opp = m.players.filter((o) => o.team !== u.team && !o.benched && Math.hypot(o.x - ball.x, o.y - ball.y) < 2.5);
    if (!opp.length) return false;
    const mates = m.players.filter((o) => o.team === u.team && !o.user && !o.benched && Math.hypot(o.x - ball.x, o.y - ball.y) < 2.5);
    const diff = GK.clamp(0.15 + opp.length * 0.18 + opp.reduce((a, o) => a + sk01(o.rating('rebound')), 0) / opp.length * 0.35 - mates.length * 0.15, 0, 1);
    Q.slider({ title: 'REBOUND!', sub: `${opp.length} on you${mates.length ? `, ${mates.length} helping` : ''} — time the jump`, diff, col: '#ffd84a' }, (hit) => {
      if (ball.holder) return;
      const who = hit ? u : opp.sort((a, b) => b.rating('rebound') - a.rating('rebound'))[0];
      ball.give(who, 'rebound'); GK.emit('sfx', 'catch');
      if (hit) { GK.emit('banner', { text: 'BOARD!', sub: 'You climbed the ladder', kind: 'score' }); u.breath2(1); }
    });
    return true;
  };
  // blocks: you going up on a shooter, or someone going up on your shot
  Q.blockCheck = function (m, f, d) {
    if (!live(m) || !(d.user || f.shooter.user) || f.qteDone || Math.random() > 0.35) return false;
    f.qteDone = true;
    const youBlock = d.user, s = f.shooter;
    const diff = youBlock ? sk01(s.rating(f.shotKind === 'jumper' ? 'three' : 'finish')) : sk01(d.rating('block'));
    Q.slider({ title: youBlock ? 'BLOCK!' : 'RISE UP!', sub: youBlock ? `swat ${nm(s)}'s shot` : `${nm(d)} is in the air — get it off`, diff, col: youBlock ? '#ff8a6a' : '#7cff8a' }, (hit) => {
      if (f.done || f.blocked) return;
      const blockerWins = youBlock ? hit : !hit;
      f.rolled.add(d);
      if (blockerWins) m.ref.block(m.ball, f, d);
      else { d.stagger(0.4, 0); if (!youBlock && !f.made && Math.random() < 0.3) f.made = true; GK.emit('banner', { text: youBlock ? 'MISSED IT' : 'OVER HIM!', kind: 'ref' }); }
    });
    return true;
  };

  // a race against the opponent: his bar fills over `secs`; when it's full you lose
  function oppTimer(area, secs, onOut) {
    const bar = area.querySelector('.qbar.op i'), t0 = performance.now();
    let dead = false;
    const tick = () => { if (dead) return; const f = (performance.now() - t0) / 1000 / secs; bar.style.width = Math.min(100, f * 100) + '%'; if (f >= 1) { dead = true; onOut(); } else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    return { stop: () => (dead = true) };
  }
  const meBar = (area, f) => { const b = area.querySelector('.qbar.me i'); if (b) b.style.width = Math.min(100, f * 100) + '%'; };
  const once = (done) => { let used = false; return (v) => { if (used) return; used = true; done(v); }; };

  // ---------------------------------------------------------------- MEMORY: find the 4 matching cards
  function memory(box, s, area, done) {
    done = once(done);
    const SY = ['★', '●', '▲', '◆', '■', '✦', '✚', '☾'], target = GK.pick(SY);
    const others = GK.shuffle(SY.filter((x) => x !== target)).slice(0, 4);
    const cards = GK.shuffle([target, target, target, target].concat(others, others));
    box.innerHTML = `<div class="qtarget">find all four <b>${target}</b></div><div class="mgrid">${cards.map((c, i) => `<button class="mcard up" data-i="${i}"><span>${c}</span></button>`).join('')}</div>`;
    const btns = [...box.querySelectorAll('.mcard')];
    let found = 0, lock = true, timer = null;
    after(1500 - s * 700, () => { btns.forEach((b) => b.classList.remove('up')); lock = false; timer = oppTimer(area, (6 - s * 2.6) * 0.75, () => done(false)); });
    btns.forEach((b) => b.onclick = () => {
      if (lock || b.classList.contains('ok')) return;
      const c = cards[+b.dataset.i];
      if (c === target) { b.classList.add('up', 'ok'); found++; meBar(area, found / 4); shake(1); GK.emit('sfx', 'tick'); if (found === 4) { timer && timer.stop(); done(true); } }
      else { b.classList.add('up', 'bad'); lock = true; flash('rgba(255,60,40,0.35)'); after(550, () => { b.classList.remove('up', 'bad'); lock = false; }); }
    });
  }
  memory.title = 'MEMORY'; memory.hint = 'Remember them — then find the four matching cards';

  // ---------------------------------------------------------------- MENTAL MATH: first to the answer
  function calc(box, s, area, done) {
    done = once(done);
    const r = (a, b) => GK.randi(a, b);
    let q, a;
    if (s < 0.35) { const x = r(4, 19), y = r(3, 15); q = `${x} + ${y}`; a = x + y; }
    else if (s < 0.7) { const x = r(3, 9), y = r(4, 12), z = r(2, 15); q = `${x} × ${y} − ${z}`; a = x * y - z; }
    else { const x = r(6, 13), y = r(6, 13), z = r(11, 40); q = `${x} × ${y} + ${z}`; a = x * y + z; }
    const opts = GK.shuffle([a, a + GK.pick([1, 2, 10]), a - GK.pick([1, 3, 10]), a + GK.pick([-11, 4, 12, 7])].filter((v, i, arr) => arr.indexOf(v) === i)).slice(0, 4);
    if (!opts.includes(a)) opts[0] = a;
    box.innerHTML = `<div class="qmath">${q} = ?</div><div class="qopts">${GK.shuffle(opts).map((o) => `<button class="qopt">${o}</button>`).join('')}</div>`;
    const timer = oppTimer(area, (5 - s * 2.2) * 0.75, () => done(false));
    box.querySelectorAll('.qopt').forEach((b) => b.onclick = () => { timer.stop(); const ok = +b.textContent === a; b.classList.add(ok ? 'ok' : 'bad'); meBar(area, ok ? 1 : 0); shake(ok ? 1 : 2); after(250, () => done(ok)); });
  }
  calc.title = 'MENTAL MATH'; calc.hint = 'First to the answer wins';

  // ---------------------------------------------------------------- LIGHT PADS: follow the pattern; first to lose track loses
  function pads(box, s, area, done) {
    done = once(done);
    const COLS = ['#ff5a5a', '#5ab8ff', '#7cff6a', '#ffd84a'];
    box.innerHTML = `<div class="qround"></div><div class="pgrid">${COLS.map((c, i) => `<button class="pad" data-i="${i}" style="--c:${c}"></button>`).join('')}</div>`;
    const padEls = [...box.querySelectorAll('.pad')], rnd = box.querySelector('.qround');
    const oppFails = s < 0.35 ? 1 : s < 0.7 ? 2 : 3; // the round where HE loses track
    const flashT = 230 - s * 100;
    let seq = [], round = 0, pos = 0, input = false, idle = null;
    const lit = (i, ms) => { padEls[i].classList.add('lit'); GK.emit('sfx', 'tick'); after(ms, () => padEls[i].classList.remove('lit')); };
    const nextRound = () => {
      round++; if (round > oppFails) { rnd.textContent = `${'…'} he lost track!`; meBar(area, 1); return after(400, () => done(true)); }
      rnd.textContent = `Round ${round}`; area.querySelector('.qbar.op i').style.width = (round - 1) / oppFails * 100 + '%';
      seq = seq.length ? seq.concat([GK.randi(0, 3)]) : Array.from({ length: 3 + Math.round(s * 2) }, () => GK.randi(0, 3));
      input = false; pos = 0;
      seq.forEach((v, k) => after(380 + k * (flashT + 55), () => lit(v, flashT)));
      after(380 + seq.length * (flashT + 55), () => { input = true; arm(); });
    };
    const arm = () => { clearTimeout(idle); idle = setTimeout(() => { if (input) { input = false; done(false); } }, 1300 - s * 450); };
    padEls.forEach((b) => b.onclick = () => {
      if (!input) return; const i = +b.dataset.i; lit(i, 140); shake(1);
      if (i !== seq[pos]) { input = false; clearTimeout(idle); b.classList.add('bad'); return after(300, () => done(false)); }
      pos++; meBar(area, (round - 1 + pos / seq.length) / oppFails); arm();
      if (pos >= seq.length) { input = false; clearTimeout(idle); flash('rgba(120,255,160,0.3)'); after(350, nextRound); }
    });
    nextRound();
  }
  pads.title = 'LIGHT PADS'; pads.hint = 'Repeat the pattern — the first to lose track loses';

  // ---------------------------------------------------------------- STROOP: tap the INK colour, not the word
  function stroop(box, s, area, done) {
    done = once(done);
    const C = [['RED', '#ff4a4a'], ['BLUE', '#4a9aff'], ['GREEN', '#4ae86a'], ['YELLOW', '#ffd84a']];
    const need = 3 + Math.round(s * 2);
    box.innerHTML = `<div class="sword"></div><div class="qopts">${GK.shuffle(C.slice()).map(([n]) => `<button class="qopt sopt">${n}</button>`).join('')}</div>`;
    const word = box.querySelector('.sword');
    let got = 0, ink = null;
    const next = () => { const w = GK.pick(C); let k; do { k = GK.pick(C); } while (k[0] === w[0]); ink = k[0]; word.textContent = w[0]; word.style.color = k[1]; word.classList.remove('pop'); void word.offsetWidth; word.classList.add('pop'); };
    const timer = oppTimer(area, need * (1.7 - s * 0.65) * 0.75, () => done(false));
    box.querySelectorAll('.sopt').forEach((b) => b.onclick = () => {
      if (b.textContent !== ink) { timer.stop(); b.classList.add('bad'); shake(2); return after(250, () => done(false)); }
      got++; meBar(area, got / need); shake(1); GK.emit('sfx', 'tick');
      if (got >= need) { timer.stop(); return done(true); }
      next();
    });
    next();
  }
  stroop.title = 'STROOP'; stroop.hint = 'Tap the colour of the INK — not what the word says';

  // ---------------------------------------------------------------- TAP CIRCLES: hit them before they close
  function taps(box, s, area, done) {
    done = once(done);
    const N = 6, need = 4 + Math.round(s * 2), life = (950 - s * 380) * 0.8;
    box.innerHTML = '<div class="tfield"></div>';
    const f = box.querySelector('.tfield');
    let i = 0, hits = 0, miss = 0;
    const spawn = () => {
      if (hits >= need) return done(true);
      if (N - miss < need || i >= N) return done(false);
      i++;
      const c = h(`<button class="tc" style="left:${8 + Math.random() * 76}%;top:${8 + Math.random() * 72}%;--life:${life}ms"><i></i><b>${i}</b></button>`);
      f.appendChild(c);
      let gone = false;
      const t = setTimeout(() => { if (gone) return; gone = true; miss++; c.classList.add('miss'); area.querySelector('.qbar.op i').style.width = miss / (N - need + 1) * 100 + '%'; after(160, () => { c.remove(); spawn(); }); }, life);
      c.onpointerdown = (e) => { e.preventDefault(); if (gone) return; gone = true; clearTimeout(t); hits++; meBar(area, hits / need); c.classList.add('hit'); shake(1); GK.emit('sfx', 'tick'); after(140, () => { c.remove(); spawn(); }); };
    };
    spawn();
  }
  taps.title = 'TAP CIRCLES'; taps.hint = 'Hit each circle before its ring closes';
})(window.GK);
