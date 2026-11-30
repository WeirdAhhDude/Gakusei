// Gakusei — DUELS. When you're dribbling into a set defender, or you're in your stance on a dribbler, there's a 20%
// chance the moment turns into a one-on-one duel: the game freezes, his portrait slides in, maybe a couple of lines
// get exchanged (or just "..."), then a quick minigame against him. His strength sets how fast he is.
// Win: he's frozen and slowed for a beat and you burst out of it. Lose: the other way round.
// Minigames: MEMORY (find the 4 matching cards), MENTAL MATH, LIGHT PADS (follow the pattern), STROOP (tap the ink
// colour, not the word), TAP CIRCLES (osu-style).
'use strict';
(function (GK) {
  const Q = (GK.qte = { active: false, cd: 6, engaged: null });
  const $ = (s) => document.querySelector(s);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  const after = (ms, f) => setTimeout(f, ms);
  const portraits = new Map();
  function portrait(p) {
    let u = portraits.get(p.look.key); if (u) return u;
    u = GK.sprites.headIcon(p.look).toDataURL(); portraits.set(p.look.key, u); return u;
  }
  const shake = (n = 1) => { const el = $('#qte'); el.classList.remove('shk', 'shk2'); void el.offsetWidth; el.classList.add(n > 1 ? 'shk2' : 'shk'); };
  const flash = (col) => { const f = $('#qte .qflash'); if (!f) return; f.style.background = col; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };

  // ---------------------------------------------------------------- when does a duel happen?
  Q.check = function (m, dt) {
    Q.cd = Math.max(0, Q.cd - dt);
    const u = m.user; if (!u || u.benched || m.phase !== 'live' || Q.active) return;
    let opp = null, role = null;
    if (u.hasBall && u.dribbling) { opp = m.players.find((o) => o.team !== u.team && !o.benched && o.in.stance && o.state === 'free' && GK.dist(o, u) < 1.4); role = 'attack'; }
    else if (u.in.stance && !u.hasBall) { const hb = m.ball.holder; if (hb && hb.team !== u.team && hb.dribbling && GK.dist(u, hb) < 1.4) { opp = hb; role = 'defend'; } }
    const key = opp ? opp.id : null;
    if (key === Q.engaged) return;
    Q.engaged = key;
    if (opp && Q.cd <= 0 && Math.random() < 0.2) Q.start(m, u, opp, role);
  };

  // ---------------------------------------------------------------- the duel
  const LINES = {
    attack: { opp: ['What you think you gonna do?', 'Try me.', 'You\'re not getting past me.', 'Too slow.', 'Come on then.', 'I\'ve seen your moves.'], you: ['Watch.', 'Move.', 'We\'ll see.', '…', 'Blink and you\'ll miss it.'], end: ['…', 'Tch.', 'Bring it.', 'Hmph.'] },
    defend: { opp: ['Out of my way.', 'You can\'t guard me.', 'Watch closely.', 'Pathetic.', 'Step aside.'], you: ['Not today.', 'Try it.', '…', 'I\'m right here.'], end: ['…', 'We\'ll see.', 'Heh.'] },
  };
  Q.start = function (m, u, opp, role) {
    Q.active = true; GK.freeze = true; Q.cd = 12; const tok = Q.tok = (Q.tok || 0) + 1; // stale timers from an old duel do nothing
    const el = $('#qte');
    const str = role === 'attack' ? (opp.rating('perD') + opp.rating('steal')) / 2 : (opp.rating('handle') + opp.rating('speed')) / 2;
    const s = GK.clamp((str - 52) / 36, 0, 1); // 0 easy … 1 brutal
    el.innerHTML = `<div class="qbg"></div><div class="qlines"></div><div class="qflash"></div>
      <div class="qtop"><div class="qp me"><img src="${portrait(u)}"><b>${GK.esc(nm(u))}</b></div><div class="qvs">VS</div><div class="qp op"><img src="${portrait(opp)}"><b>${GK.esc(nm(opp))}</b><small>${'★'.repeat(1 + Math.round(s * 4))}</small></div></div>
      <div class="qtalk"></div><div class="qgame"></div>`;
    el.className = 'on in';
    GK.emit('sfx', 'whistle'); shake(2);
    GK.memo('DUEL', u, opp);
    const L = LINES[role], talk = $('#qte .qtalk');
    const script = Math.random() < 0.4 ? [[opp, '…']] : [[opp, GK.pick(L.opp)], [u, GK.pick(L.you)]].concat(Math.random() < 0.5 ? [[opp, GK.pick(L.end)]] : []);
    let i = 0;
    const sayNext = () => {
      if (tok !== Q.tok) return;
      if (i >= script.length) { talk.innerHTML = ''; return go(); }
      const [who, text] = script[i++];
      talk.innerHTML = ''; const b = h(`<div class="qsay ${who.user ? 'me' : 'op'}"><b>${GK.esc(nm(who))}</b><span></span></div>`); talk.appendChild(b);
      const sp = b.querySelector('span'); let k = 0;
      const type = () => { if (k <= text.length) { sp.textContent = text.slice(0, k++); setTimeout(type, 22); } };
      type();
      Q.next = sayNext; clearTimeout(Q.tm); Q.tm = setTimeout(sayNext, 700 + text.length * 40);
    };
    talk.onclick = () => { clearTimeout(Q.tm); if (Q.next) Q.next(); };
    after(450, sayNext);
    const go = () => {
      Q.next = null; if (tok !== Q.tok || !$('#qte .qgame')) return;
      const games = [memory, calc, pads, stroop, taps];
      const g = Q.force != null ? games[Q.force] : GK.pick(games), area = $('#qte .qgame');
      el.classList.add('fight'); flash('rgba(255,255,255,0.8)'); shake(2); GK.emit('sfx', 'block');
      area.innerHTML = `<div class="qtitle">${g.title}</div><div class="qhint">${g.hint}</div><div class="qbars"><div class="qbar me"><i></i></div><div class="qbar op"><i></i></div></div><div class="qbox"></div>`;
      after(650, () => { if (tok === Q.tok) g(area.querySelector('.qbox'), s, area, (win) => { if (tok === Q.tok) finish(m, u, opp, role, win); }); });
    };
  };
  function finish(m, u, opp, role, win) {
    const el = $('#qte');
    el.classList.add(win ? 'won' : 'lost');
    const res = h(`<div class="qres ${win ? 'w' : 'l'}">${win ? 'YOU WIN THE DUEL' : 'YOU LOSE THE DUEL'}</div>`); el.appendChild(res);
    flash(win ? 'rgba(120,255,160,0.6)' : 'rgba(255,80,60,0.6)'); shake(2); GK.emit('sfx', win ? 'steal' : 'block');
    GK.memo(win ? 'DW' : 'DL', u, opp);
    after(900, () => {
      el.className = ''; el.innerHTML = ''; Q.active = false; GK.freeze = false; Q.engaged = opp.id;
      const W = win ? u : opp, Lz = win ? opp : u;
      Lz.stagger(0.55, 0); Lz.offT = Math.max(Lz.offT, 0.7); Lz.vx *= 0.2; Lz.vy *= 0.2;   // frozen and slowed for a beat
      W.boostT = 1.6; W.addAdren(10); W.breath2(2);                                         // a burst out of it
      if (W.hasBall) { W.invulnT = Math.max(W.invulnT, 0.7); W.rush(); }
      else if (W === u && role === 'defend' && m.ball.holder === opp && Math.random() < 0.5) { m.ball.drop(opp); m.ball.lastTouch = u; m.ball.poke = { by: u, from: opp }; opp.noPickT = 0.6; }
      GK.emit('kick', 1.4); GK.cine(win ? 'steal' : 'perfect', W);
      GK.emit('toast', win ? `You beat ${nm(opp)}` : `${nm(opp)} got the better of you`);
    });
  }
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
    after(1500 - s * 700, () => { btns.forEach((b) => b.classList.remove('up')); lock = false; timer = oppTimer(area, 6 - s * 2.6, () => done(false)); });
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
    const timer = oppTimer(area, 5 - s * 2.2, () => done(false));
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
    const flashT = 430 - s * 170;
    let seq = [], round = 0, pos = 0, input = false, idle = null;
    const lit = (i, ms) => { padEls[i].classList.add('lit'); GK.emit('sfx', 'tick'); after(ms, () => padEls[i].classList.remove('lit')); };
    const nextRound = () => {
      round++; if (round > oppFails) { rnd.textContent = `${'…'} he lost track!`; meBar(area, 1); return after(400, () => done(true)); }
      rnd.textContent = `Round ${round}`; area.querySelector('.qbar.op i').style.width = (round - 1) / oppFails * 100 + '%';
      seq = seq.length ? seq.concat([GK.randi(0, 3)]) : Array.from({ length: 3 + Math.round(s * 2) }, () => GK.randi(0, 3));
      input = false; pos = 0;
      seq.forEach((v, k) => after(500 + k * (flashT + 120), () => lit(v, flashT)));
      after(500 + seq.length * (flashT + 120), () => { input = true; arm(); });
    };
    const arm = () => { clearTimeout(idle); idle = setTimeout(() => { if (input) { input = false; done(false); } }, 2200 - s * 700); };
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
    const timer = oppTimer(area, need * (1.7 - s * 0.65), () => done(false));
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
    const N = 6, need = 4 + Math.round(s * 2), life = 950 - s * 380;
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
