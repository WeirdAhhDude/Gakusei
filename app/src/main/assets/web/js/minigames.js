// Gakusei — COGNITIVE GAMES: what a class is (and the first part of every practice). Each runs about a minute.
//   math      Mental math sprint (number pad)            · memory   Flash grid: tap the squares that lit up
//   eagle     Eagle Eye: follow the ball under the cups   · react    The whistle: tap the instant the light goes green
//   plays     Play sequence: repeat the set play's arrows · stroop   Colour words: tap the INK colour, not the word
// GK.mini.run(kind, { title, sub, secs }, done(score 0..1, raw))
'use strict';
(function (GK) {
  const MG = (GK.mini = {});
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = GK.esc;
  MG.KINDS = { math: 'Mental math', memory: 'Flash memory', eagle: 'Eagle Eye', react: 'The whistle', plays: 'Play sequence', stroop: 'Colour words', mash: 'Suicide sprints', count: 'Count the passes', rhythm: 'Footwork rhythm' };
  MG.active = false;
  MG.run = function (kind, opts, done) {
    const secs = MG.testSecs || opts.secs || 60;
    MG.active = true; GK.paused = true;
    const el = h(`<div id="mini"><div class="mgTop"><b>${esc(opts.title || MG.KINDS[kind])}</b><small>${esc(opts.sub || '')}</small><div class="mgBar"><i></i></div><div class="mgScore">0</div></div><div class="mgBody"></div><div class="mgHint"></div></div>`);
    document.body.appendChild(el);
    const body = el.querySelector('.mgBody'), bar = el.querySelector('.mgBar i'), sc = el.querySelector('.mgScore'), hint = el.querySelector('.mgHint');
    let score = 0, best = 0, over = false, t0 = 0;
    const ctx = { body, hint, add: (n, of = 1) => { score += n; best += of; sc.textContent = Math.max(0, Math.round(score)); }, setBest: (n) => (best = n), ended: () => over, flash: (ok) => { el.classList.remove('ok', 'no'); void el.offsetWidth; el.classList.add(ok ? 'ok' : 'no'); GK.emit('sfx', ok ? 'catch' : 'block'); } };
    const finish = () => {
      if (over) return; over = true;
      const f = best ? GK.clamp(score / best, 0, 1) : 0;
      body.innerHTML = `<div class="mgEnd"><div class="mgGrade">${f >= 0.85 ? 'S' : f >= 0.7 ? 'A' : f >= 0.5 ? 'B' : f >= 0.3 ? 'C' : 'D'}</div><p>${Math.round(score)} / ${Math.round(best)} · ${Math.round(f * 100)}%</p><button class="btn" id="mgOk">Continue</button></div>`;
      hint.textContent = '';
      body.querySelector('#mgOk').onclick = () => { el.remove(); MG.active = false; GK.paused = false; done && done(f, score); };
    };
    // a 3-2-1 first
    body.innerHTML = `<div class="mgIntro"><p>${esc(opts.howto || HOWTO[kind])}</p><div class="mgCount">3</div></div>`;
    let n = 3; const cd = setInterval(() => { n--; const c = body.querySelector('.mgCount'); if (c) c.textContent = n > 0 ? n : 'GO!'; if (n < 0) { clearInterval(cd); start(); } }, 650);
    function start() {
      body.innerHTML = ''; t0 = performance.now();
      GAMES[kind](ctx, opts);
      const tick = () => { if (over) return; const f = (performance.now() - t0) / 1000 / secs; bar.style.width = Math.max(0, 100 - f * 100) + '%'; if (f >= 1) finish(); else requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
  };
  const HOWTO = {
    math: 'Solve as many as you can. Type the answer, ✔ to submit.',
    memory: 'Squares light up for a moment — tap the same squares. It gets harder each round.',
    eagle: 'Watch the ball go under a cup, follow the shuffle, tap the right cup.',
    react: 'Wait for GREEN, then tap as fast as you can. Tapping early costs you.',
    plays: 'Watch the play (arrows), then repeat it in order. One more step every round.',
    stroop: 'Tap the colour of the INK — not the word you read.',
    mash: 'Riko\'s suicides: hammer the button to run each lap before her whistle. Keep the pace!',
    count: 'Watch the WHITE team pass the ball. How many passes? (Ignore the black team.)',
    rhythm: 'Tap when the ring closes on the circle. Footwork is rhythm.',
  };
  const GAMES = {};
  // ---------------------------------------------------------------- mental math
  GAMES.math = (C, o) => {
    const lv = o.level || 1; let ans = 0, typed = '';
    C.body.innerHTML = `<div class="mgQ"></div><div class="mgA"></div><div class="mgPad">${[7, 8, 9, 4, 5, 6, 1, 2, 3, '−', 0, '⌫'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}<button class="go" data-k="ok">✔</button></div>`;
    const q = C.body.querySelector('.mgQ'), a = C.body.querySelector('.mgA');
    const next = () => {
      const k = Math.floor(Math.random() * (lv > 1 ? 4 : 3)); let x, y;
      if (k === 0) { x = GK.randi(8, 60 * lv); y = GK.randi(5, 40 * lv); ans = x + y; q.textContent = `${x} + ${y}`; }
      else if (k === 1) { x = GK.randi(20, 80 * lv); y = GK.randi(3, x); ans = x - y; q.textContent = `${x} − ${y}`; }
      else if (k === 2) { x = GK.randi(2, 9 + lv * 2); y = GK.randi(2, 12); ans = x * y; q.textContent = `${x} × ${y}`; }
      else { y = GK.randi(2, 9); ans = GK.randi(2, 12); x = ans * y; q.textContent = `${x} ÷ ${y}`; }
      typed = ''; a.textContent = '_'; C.setBest(0);
    };
    C.body.querySelectorAll('.mgPad button').forEach((b) => (b.onpointerdown = (e) => {
      e.preventDefault(); if (C.ended()) return; const k = b.dataset.k;
      if (k === 'ok') { const ok = +typed === ans && typed !== ''; C.add(ok ? 1 : 0, 1); C.flash(ok); next(); return; }
      if (k === '⌫') typed = typed.slice(0, -1); else if (k === '−') typed = typed.startsWith('-') ? typed.slice(1) : '-' + typed; else if (typed.length < 5) typed += k;
      a.textContent = typed || '_';
    }));
    next();
  };
  // ---------------------------------------------------------------- flash memory
  GAMES.memory = (C) => {
    let n = 3, lock = true, pick = [], want = [];
    C.body.innerHTML = '<div class="mgGrid"></div>';
    const g = C.body.querySelector('.mgGrid');
    for (let i = 0; i < 16; i++) g.appendChild(h(`<button data-i="${i}"></button>`));
    const cells = [...g.children];
    const round = () => {
      lock = true; pick = []; cells.forEach((c) => (c.className = ''));
      want = GK.shuffle([...Array(16).keys()]).slice(0, Math.min(12, n));
      setTimeout(() => { want.forEach((i) => cells[i].classList.add('lit')); C.hint.textContent = 'Remember…'; }, 300);
      setTimeout(() => { cells.forEach((c) => c.classList.remove('lit')); lock = false; C.hint.textContent = `Tap the ${want.length} squares`; }, 300 + 900 + n * 120);
    };
    cells.forEach((c) => (c.onpointerdown = (e) => {
      e.preventDefault(); if (lock || C.ended()) return; const i = +c.dataset.i; if (pick.includes(i)) return;
      pick.push(i);
      if (want.includes(i)) { c.classList.add('ok'); if (pick.length === want.length) { C.add(want.length, want.length); C.flash(true); n++; lock = true; setTimeout(round, 500); } }
      else { c.classList.add('no'); C.add(pick.length - 1, want.length); C.flash(false); n = Math.max(3, n - 1); lock = true; want.forEach((k) => cells[k].classList.add('lit')); setTimeout(round, 900); }
    }));
    round();
  };
  // ---------------------------------------------------------------- eagle eye (the shell game)
  GAMES.eagle = (C) => {
    let cups = 3, speed = 1, lock = true, ballAt = 0, order = [];
    C.body.innerHTML = '<div class="mgCups"></div>';
    const box = C.body.querySelector('.mgCups');
    const round = () => {
      box.innerHTML = ''; lock = true;
      const els = []; for (let i = 0; i < cups; i++) { const c = h(`<button class="cup"><i></i></button>`); c.style.left = `${(i + 0.5) / cups * 100}%`; box.appendChild(c); els.push(c); }
      order = [...Array(cups).keys()]; ballAt = GK.randi(0, cups - 1);
      els[ballAt].classList.add('ball'); C.hint.textContent = 'The ball is here…';
      const pos = (k) => `${(order.indexOf(k) + 0.5) / cups * 100}%`;
      setTimeout(() => {
        els[ballAt].classList.remove('ball'); C.hint.textContent = 'Watch…';
        let swaps = 3 + cups + Math.floor(speed * 2), i = 0;
        const dur = Math.max(160, 520 - speed * 70);
        els.forEach((e) => (e.style.transition = `left ${dur}ms ease-in-out`));
        const sw = () => {
          if (C.ended()) return;
          if (i++ >= swaps) { lock = false; C.hint.textContent = 'Where is it?'; return; }
          const a = GK.randi(0, cups - 1); let b = GK.randi(0, cups - 2); if (b >= a) b++;
          const ia = order.indexOf(a), ib = order.indexOf(b); order[ia] = b; order[ib] = a;
          els.forEach((e, k) => (e.style.left = pos(k)));
          setTimeout(sw, dur + 40);
        };
        sw();
      }, 900);
      els.forEach((e, k) => (e.onpointerdown = (ev) => {
        ev.preventDefault(); if (lock || C.ended()) return; lock = true;
        const ok = k === ballAt; e.classList.add(ok ? 'ok' : 'no'); els[ballAt].classList.add('ball');
        C.add(ok ? 1 : 0, 1); C.flash(ok);
        if (ok) { speed += 0.6; if (speed > 2.5 && cups < 5) { cups++; speed = 1.2; } } else speed = Math.max(1, speed - 0.5);
        setTimeout(round, 800);
      }));
    };
    round();
  };
  // ---------------------------------------------------------------- the whistle (reaction)
  GAMES.react = (C) => {
    C.body.innerHTML = '<button class="mgLight">wait…</button>';
    const L = C.body.querySelector('.mgLight'); let state = 'wait', t = 0, tid = null;
    const arm = () => { state = 'wait'; L.className = 'mgLight'; L.textContent = 'wait…'; clearTimeout(tid); tid = setTimeout(() => { if (C.ended()) return; state = 'go'; t = performance.now(); L.className = 'mgLight go'; L.textContent = 'NOW!'; tid = setTimeout(() => { if (state === 'go') { C.add(0, 1); C.flash(false); L.textContent = 'too slow'; state = 'done'; setTimeout(arm, 600); } }, 1100); }, GK.rand(900, 2600)); };
    L.onpointerdown = (e) => {
      e.preventDefault(); if (C.ended()) return;
      if (state === 'wait') { clearTimeout(tid); C.add(0, 1); C.flash(false); L.className = 'mgLight no'; L.textContent = 'too early!'; state = 'done'; setTimeout(arm, 700); return; }
      if (state === 'go') { clearTimeout(tid); const ms = performance.now() - t, pts = GK.clamp((650 - ms) / 400, 0, 1); C.add(pts, 1); C.flash(pts > 0.3); L.className = 'mgLight'; L.textContent = `${Math.round(ms)} ms`; state = 'done'; setTimeout(arm, 650); }
    };
    arm();
  };
  // ---------------------------------------------------------------- play sequence (Simon, with arrows on a court)
  GAMES.plays = (C) => {
    const D = ['↑', '→', '↓', '←'], seq = []; let i = 0, lock = true;
    C.body.innerHTML = `<div class="mgShow"></div><div class="mgArrows">${D.map((d, k) => `<button data-k="${k}">${d}</button>`).join('')}</div>`;
    const show = C.body.querySelector('.mgShow'), btns = [...C.body.querySelectorAll('.mgArrows button')];
    const round = () => {
      lock = true; seq.push(GK.randi(0, 3)); i = 0; let k = 0; show.textContent = '';
      C.hint.textContent = `Watch the play (${seq.length} steps)`;
      const step = () => { if (C.ended()) return; if (k >= seq.length) { show.textContent = '?'; lock = false; C.hint.textContent = 'Your turn'; return; } show.textContent = D[seq[k]]; btns[seq[k]].classList.add('lit'); setTimeout(() => { btns.forEach((b) => b.classList.remove('lit')); show.textContent = ''; k++; setTimeout(step, 160); }, Math.max(260, 560 - seq.length * 20)); };
      setTimeout(step, 500);
    };
    btns.forEach((b, k) => (b.onpointerdown = (e) => {
      e.preventDefault(); if (lock || C.ended()) return;
      if (k === seq[i]) { i++; b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 150); if (i >= seq.length) { C.add(seq.length, seq.length); C.flash(true); setTimeout(round, 500); } }
      else { C.add(i, seq.length); C.flash(false); seq.length = Math.max(0, seq.length - 2); setTimeout(round, 700); }
    }));
    round();
  };
  // ---------------------------------------------------------------- colour words
  GAMES.stroop = (C) => {
    const COLS = [['RED', '#e8202c'], ['BLUE', '#2a6ae8'], ['GREEN', '#2aa84a'], ['YELLOW', '#e8b830'], ['PURPLE', '#8a3ad8']];
    C.body.innerHTML = `<div class="mgWord"></div><div class="mgCols">${COLS.map(([n, c], k) => `<button data-k="${k}" style="background:${c}">${n.toLowerCase()}</button>`).join('')}</div>`;
    const w = C.body.querySelector('.mgWord'); let ink = 0;
    const next = () => { const word = GK.randi(0, 4); ink = GK.randi(0, 4); if (Math.random() < 0.75 && ink === word) ink = (ink + 1) % 5; w.textContent = COLS[word][0]; w.style.color = COLS[ink][1]; };
    C.body.querySelectorAll('.mgCols button').forEach((b) => (b.onpointerdown = (e) => { e.preventDefault(); if (C.ended()) return; const ok = +b.dataset.k === ink; C.add(ok ? 1 : 0, 1); C.flash(ok); next(); }));
    next();
  };

  // ---------------------------------------------------------------- suicide sprints (mash)
  GAMES.mash = (C) => {
    C.body.innerHTML = `<div class="mgMash"><div class="mgLap">Lap 1</div><div class="mgRun"><i></i></div><button class="mgTap">RUN!</button></div>`;
    const lapEl = C.body.querySelector('.mgLap'), bar = C.body.querySelector('.mgRun i'), btn = C.body.querySelector('.mgTap');
    let lap = 1, prog = 0, lapT = performance.now();
    const need = () => 10 + lap * 2;
    btn.onpointerdown = (e) => { e.preventDefault(); if (C.ended()) return; prog++; bar.style.width = Math.min(100, prog / need() * 100) + '%';
      if (prog >= need()) { const secs = (performance.now() - lapT) / 1000, ok = secs < 2.6 + lap * 0.35; C.add(ok ? 1 : 0.4, 1); C.flash(ok); lap++; prog = 0; lapT = performance.now(); lapEl.textContent = 'Lap ' + lap; bar.style.width = '0%'; } };
  };
  // ---------------------------------------------------------------- count the passes (the famous attention test)
  GAMES.count = (C) => {
    C.body.innerHTML = `<canvas class="mgCv" width="300" height="200"></canvas><div class="mgAns"></div>`;
    const cv = C.body.querySelector('canvas'), x = cv.getContext('2d'), ans = C.body.querySelector('.mgAns');
    const round = () => {
      if (C.ended()) return;
      const dots = Array.from({ length: 6 }, (_, i) => ({ x: 40 + Math.random() * 220, y: 30 + Math.random() * 140, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, w: i < 3 }));
      const balls = [{ team: true, from: 0, to: 1, t: 0 }, { team: false, from: 3, to: 4, t: 0.5 }];
      let passes = 0, t0 = performance.now(), last = t0; const dur = 7000 + Math.random() * 2000; ans.innerHTML = '';
      const frame = (now) => {
        if (C.ended()) return; const dt = (now - last) / 1000; last = now;
        dots.forEach((d) => { d.x += d.vx * dt; d.y += d.vy * dt; if (d.x < 14 || d.x > 286) d.vx *= -1; if (d.y < 14 || d.y > 186) d.vy *= -1; });
        x.fillStyle = '#2a2a30'; x.fillRect(0, 0, 300, 200);
        dots.forEach((d) => { x.fillStyle = d.w ? '#f4f4f4' : '#111'; x.strokeStyle = '#888'; x.beginPath(); x.arc(d.x, d.y, 9, 0, 7); x.fill(); x.stroke(); });
        balls.forEach((b) => { b.t += dt * 1.3; if (b.t >= 1) { b.t = 0; if (b.team) passes++; b.from = b.to; const pool = b.team ? [0, 1, 2] : [3, 4, 5]; b.to = pool.filter((k) => k !== b.from)[Math.floor(Math.random() * 2)]; } const a = dots[b.from], c = dots[b.to], k = Math.max(0, b.t); x.fillStyle = b.team ? '#e8702a' : '#7a7a90'; x.beginPath(); x.arc(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k - Math.sin(k * Math.PI) * 14, 4, 0, 7); x.fill(); });
        if (now - t0 < dur) requestAnimationFrame(frame);
        else { x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(0, 0, 300, 200); const opts = GK.shuffle([passes, passes + 1, Math.max(0, passes - 1), passes + 2]); ans.innerHTML = opts.map((n) => `<button data-n="${n}">${n}</button>`).join(''); ans.querySelectorAll('button').forEach((bt) => (bt.onpointerdown = (e) => { e.preventDefault(); const ok = +bt.dataset.n === passes; C.add(ok ? 1 : 0, 1); C.flash(ok); setTimeout(round, 300); })); }
      };
      requestAnimationFrame(frame);
    };
    round();
  };
  // ---------------------------------------------------------------- footwork rhythm
  GAMES.rhythm = (C) => {
    C.body.innerHTML = `<div class="mgRh"><div class="mgRing"></div><div class="mgCore"></div></div><button class="mgTap">STEP</button>`;
    const ring = C.body.querySelector('.mgRing'), btn = C.body.querySelector('.mgTap');
    let t0 = performance.now(), per = 1100, hit = false;
    const loop = (now) => { if (C.ended()) return; let k = ((now - t0) % per) / per; if (now - t0 >= per && !hit && ((now - t0) % per) < 40) { C.add(0, 1); C.flash(false); } if (((now - t0) % per) < 30) hit = false; ring.style.transform = `translate(-50%,-50%) scale(${2.4 - k * 1.6})`; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    btn.onpointerdown = (e) => { e.preventDefault(); if (C.ended() || hit) return; const k = ((performance.now() - t0) % per) / per, err = Math.abs(2.4 - k * 1.6 - 1); hit = true; const ok = err < 0.16; C.add(ok ? 1 : err < 0.3 ? 0.5 : 0, 1); C.flash(ok); if (ok) per = Math.max(620, per - 25); };
  };
})(window.GK);
