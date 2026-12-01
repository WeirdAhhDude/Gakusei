// Gakusei — FIGHTS, ported from Mirehollow. Turn-based, inside a conversation (Undertale-style): type an *attack* in
// asterisks and it hits or misses depending on who you're up against; then it's their turn and you dodge their attacks
// with a ❤️ in a box (a 3-2-1 countdown first). Group fights, running away, knockouts (you wake up in the nurse's office).
// People who see it react, film it, and it becomes a rumor — and your reputation takes it.
'use strict';
(function (GK) {
  const F = (GK.fight = {});
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  F.hp = () => { const v = GK.store.get('hp', 100); return v == null ? 100 : v; };
  F.setHp = (v) => { GK.store.set('hp', GK.clamp(Math.round(v), 0, 100)); F.bar(); };
  F.heal = (n) => F.setHp(F.hp() + n);
  const VIOLENCE = /\b(punch\w*|hit|hits|hitting|slap\w*|kick\w*|shov\w*|smack\w*|headbutt\w*|attack\w*|tackl\w*|elbows?|uppercut\w*|socks?|clobber\w*|wallop\w*|pummel\w*|throws? (?:a |the |my )?\w+ at|swings? at|bonks?|whacks?|body ?slam\w*|suplex\w*|karate.?chop\w*|trips?|knees? (?:him|her|them)|stomps? on|pushes|jabs?|hooks?|grabs? .* collar)\b/i;
  F.actsOf = (text) => (String(text).match(/\*([^*]+)\*/g) || []).join(' ').replace(/\*/g, '').trim();
  F.isAttack = (text) => { const a = F.actsOf(text); return !!a && VIOLENCE.test(a) && !/\b(playful\w*|gently|pretend\w*|fake\w*|high.?five|fist.?bump)\b/i.test(a); };
  F.inFight = (c) => !!(c && c.combat && !c.combat.over);
  F.alive = (c) => (c && c.combat ? c.combat.enemies.filter((x) => !x.out && x.hp > 0) : []);
  const HIT = [0, 0.86, 0.72, 0.58, 0.44, 0.3], EHP = [0, 40, 60, 85, 115, 150];
  F.DIFF = ['', 'Easy', 'Normal', 'Hard', 'Very hard', 'VERY HARD ☠️'];
  const pw = (x) => GK.clamp(Math.round(x.power || 2), 1, 5);

  // ---------------------------------------------------------------- start (you swung first, or they did)
  // foes: [{ id, name, power }]
  F.begin = function (c, foes, opts = {}) {
    if (!c) return;
    if (F.inFight(c)) { foes.forEach((f) => { if (!c.combat.enemies.some((x) => x.id === f.id)) c.combat.enemies.push(Object.assign({ hp: EHP[pw(f)], max: EHP[pw(f)] }, f)); }); F.bar(); return; }
    c.combat = { spar: !!opts.spar, enemies: foes.map((f) => Object.assign({ hp: EHP[pw(f)], max: EHP[pw(f)] }, f)), round: 0, over: false, starter: opts.starter || 'player', onEnd: opts.onEnd };
    c.lines.push({ who: 'narrator', text: `${opts.spar ? 'A friendly SPAR' : 'A FIGHT'} starts: the player vs ${foes.map((f) => f.name).join(' and ')}.` });
    GK.chatlog.push({ k: 'sys', text: `⚔️ ${opts.spar ? 'Spar' : 'Fight'}: you vs ${foes.map((f) => f.name).join(', ')}` });
    GK.chat.ctl.combat(true); F.bar();
  };
  // YOUR TURN — before they answer
  F.playerMove = function (c, text, to) {
    const cb = c.combat; if (!cb || cb.over) return null;
    cb.round++;
    const acts = F.actsOf(text);
    if (!acts || !F.isAttack(text)) return 'The player did not attack this turn (they talked or did something else).';
    const alive = F.alive(c), low = acts.toLowerCase();
    const tgt = alive.find((x) => x.id === to) || alive.find((x) => low.includes(x.name.toLowerCase().split(' ').pop().toLowerCase())) || alive[0];
    if (!tgt) return null;
    const hit = Math.random() < HIT[pw(tgt)] + (GK.match ? 0 : 0.03), crit = hit && Math.random() < 0.12;
    let dmg = 0;
    if (hit) { dmg = Math.round(26 * GK.rand(0.85, 1.15) * (crit ? 1.6 : 1) * (cb.spar ? 0.75 : 1)); tgt.hp = Math.max(0, tgt.hp - dmg); }
    if (tgt.hp <= 0 || (cb.spar && tgt.hp <= tgt.max * 0.2)) tgt.out = true;
    GK.chat.popup(tgt.id, hit ? (crit ? `CRIT −${dmg}` : `−${dmg}`) : 'MISS', hit ? 'hit' : 'miss');
    F.bar();
    return `The player's move "${acts.slice(0, 120)}" ${hit ? (crit ? 'landed a CRITICAL hit on' : 'HIT') : 'MISSED'} ${tgt.name}${hit ? ` (−${dmg} HP, now ${tgt.hp}/${tgt.max})` : ' (they dodged or blocked it)'}${tgt.out ? (cb.spar ? ` — ${tgt.name} yields` : ` — ${tgt.name} is KNOCKED DOWN and can't fight any more`) : ''}.`;
  };
  // after their lines: end checks, then THEIR TURN (dodge)
  F.afterTurn = function (c) {
    const cb = c.combat; if (!cb || cb.over) return;
    if (!F.alive(c).length) { F.end(c, 'win'); return; }
    setTimeout(() => GK.chat.c === c && F.enemyTurn(c), 450);
  };
  F.enemyTurn = function (c, caption) {
    const cb = c.combat; if (!cb || cb.over) return;
    const alive = F.alive(c); if (!alive.length) { F.end(c, 'win'); return; }
    GK.chat.ctl.busy = true;
    F.dodge({ enemies: alive, spar: cb.spar, caption: caption || (alive.length > 1 ? `${alive.map((x) => x.name).join(' and ')} come at you together!` : GK.pick([`${alive[0].name} swings!`, `${alive[0].name} lunges at you!`, `${alive[0].name} isn't holding back!`])) }, (taken) => {
      if (GK.chat.c !== c || cb.over) return;
      GK.chat.ctl.busy = false;
      c.lines.push({ who: 'narrator', text: `COMBAT: ${alive.map((x) => x.name).join(' and ')} attacked — the player ${taken ? `took ${taken} damage (HP now ${F.hp()}/100)` : 'dodged everything'}.` });
      F.bar();
      if (F.hp() <= (cb.spar ? 15 : 0)) { F.end(c, 'lose'); return; }
      GK.chat.narrate('Your move.');
    });
  };
  F.tryFlee = function (c) {
    const cb = c.combat; if (!cb || cb.over) return;
    const top = Math.max(...F.alive(c).map(pw), 1);
    if (cb.spar || Math.random() < 0.72 - top * 0.1) { F.end(c, 'fled'); return; }
    const b = GK.pick(F.alive(c)); GK.chat.narrate(`${b.name} blocks your escape!`);
    F.enemyTurn(c, `${b.name} blocks your escape and attacks!`);
  };
  F.end = function (c, how) {
    const cb = c.combat; if (!cb || cb.over) return; cb.over = true;
    GK.chat.ctl.busy = false; GK.chat.ctl.combat(false); F.bar();
    const names = cb.enemies.map((x) => x.name).join(' and ');
    const txt = how === 'win' ? (cb.spar ? `You won the spar against ${names}.` : `You beat ${names}.`) : how === 'lose' ? (cb.spar ? `${names} won the spar.` : `You were beaten by ${names}.`) : how === 'fled' ? 'You got away.' : 'The fight stops.';
    c.lines.push({ who: 'narrator', text: 'FIGHT OVER: ' + txt });
    GK.chatlog.push({ k: 'sys', text: '⚔️ ' + txt });
    GK.chat.narrate(txt);
    if (cb.onEnd) cb.onEnd(how, cb);
    if (how === 'fled') setTimeout(() => GK.chat.close(), 900);
  };
  F.hide = function () { const b = document.getElementById('combatBar'); if (b) b.remove(); const d = document.querySelector('.dodge'); if (d) d.remove(); document.body.classList.remove('fighting'); };
  // the strip: round, your HP, their HP
  F.bar = function () {
    const c = GK.chat.c, cb = c && c.combat; let bar = document.getElementById('combatBar');
    if (!cb || cb.over) { if (bar) bar.remove(); return; }
    if (!bar) { bar = h('<div id="combatBar"></div>'); document.getElementById('chat').appendChild(bar); }
    bar.innerHTML = `<div class="cbtop"><b>${cb.spar ? '🤝 SPAR' : '⚔️ FIGHT'}</b> · round ${cb.round + 1} · ❤️ ${F.hp()}</div>` + cb.enemies.map((x) => `<button class="foe ${x.out ? 'out' : ''}" data-id="${x.id}"><span>${GK.esc(x.name.split(' ').pop())} <small>${F.DIFF[pw(x)]}</small></span><i style="width:${Math.max(0, x.hp / x.max * 100)}%"></i></button>`).join('');
    bar.querySelectorAll('.foe').forEach((b) => (b.onclick = () => { if (!b.classList.contains('out')) GK.chat.setTarget(b.dataset.id); }));
  };

  // ---------------------------------------------------------------- the dodge box (your ❤️ vs their attacks) — Mirehollow's
  F.dodge = function (o, done) {
    const pows = o.enemies.map(pw), maxP = Math.max(...pows);
    const dur = 3 + maxP * 0.95 + (o.enemies.length - 1) * 1.3;
    const ui = h(`<div class="dodge"><div class="dcap">${GK.esc(o.caption)}</div><canvas></canvas><div class="dinfo"><span>❤️ <b class="dhp">${F.hp()}</b></span><span class="dtime"><i></i></span></div><div class="dhint">Drag anywhere to move your ❤️ · dodge everything</div></div>`);
    document.getElementById('game').appendChild(ui); document.body.classList.add('fighting');
    const cv = ui.querySelector('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(Math.min(320, window.innerWidth * 0.86)), H = Math.round(W * 0.78);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const x = cv.getContext('2d'); x.scale(dpr, dpr);
    const heart = { x: W / 2, y: H * 0.62, r: 7 }, bullets = [], rects = [];
    let t = 0, inv = 0, taken = 0, over = false, last = performance.now(), pre = 3;
    const dmgOf = (e) => Math.max(2, Math.round((2 + pw(e) * 1.8) * (o.spar ? 0.5 : 1)));
    const add = (b) => bullets.push(Object.assign({ r: 5, life: 8, col: '#ffffff' }, b));
    const toward = (sx, sy, sp) => { const dx = heart.x - sx, dy = heart.y - sy, L = Math.hypot(dx, dy) || 1; return { vx: dx / L * sp, vy: dy / L * sp }; };
    const edge = () => { const s = GK.randi(0, 3); return s === 0 ? { x: GK.rand(0, W), y: -8 } : s === 1 ? { x: W + 8, y: GK.rand(0, H) } : s === 2 ? { x: GK.rand(0, W), y: H + 8 } : { x: -8, y: GK.rand(0, H) }; };
    const PRIM = {
      pebbles: (S, p) => { if (S.cd('a', 1.4 - p * 0.15)) add({ x: GK.rand(10, W - 10), y: -6, vx: 0, vy: 55 + p * 15, r: 5 }); },
      rain: (S, p) => { if (S.cd('a', 0.9 / (0.5 + p * 0.5))) add({ x: GK.rand(6, W - 6), y: -6, vx: GK.rand(-12, 12), vy: 70 + p * 30, r: 4.5 }); },
      side: (S, p) => { if (S.cd('a', 1.1 / (0.5 + p * 0.45))) { const l = Math.random() < 0.5; add({ x: l ? -6 : W + 6, y: GK.rand(8, H - 8), vx: (l ? 1 : -1) * (90 + p * 34), vy: 0, r: 4.5 }); } },
      aimed: (S, p) => { if (S.cd('a', 1.5 / (0.5 + p * 0.4))) { const e = edge(); add(Object.assign({ x: e.x, y: e.y, r: 4 }, toward(e.x, e.y, 110 + p * 38))); } },
      bouncers: (S, p) => { if (S.cd('a', 2.6 - p * 0.25) && bullets.filter((b) => b.bounce).length < 1 + p) add({ x: GK.rand(20, W - 20), y: 10, vx: GK.rand(-1, 1) * (60 + p * 20), vy: 50 + p * 22, r: 10 + p, bounce: true, life: 6, col: '#f4d0a0' }); },
      bars: (S, p) => { if (S.cd('b', 2.2 - p * 0.25)) { const vert = Math.random() < 0.5, gap = Math.max(30, 58 - p * 5), at = GK.rand(gap, (vert ? W : H) - gap), sp = 70 + p * 26, from = Math.random() < 0.5;
        if (vert) { rects.push({ x: 0, y: from ? -14 : H + 2, w: at - gap / 2, h: 12, vx: 0, vy: from ? sp : -sp }); rects.push({ x: at + gap / 2, y: from ? -14 : H + 2, w: W, h: 12, vx: 0, vy: from ? sp : -sp }); }
        else { rects.push({ x: from ? -14 : W + 2, y: 0, w: 12, h: at - gap / 2, vx: from ? sp : -sp, vy: 0 }); rects.push({ x: from ? -14 : W + 2, y: at + gap / 2, w: 12, h: H, vx: from ? sp : -sp, vy: 0 }); } } },
      slam: (S, p) => { if (S.cd('c', 2.8 - p * 0.3)) { const q = GK.randi(0, 3); const R = q === 0 ? { x: 0, y: 0, w: W / 2, h: H } : q === 1 ? { x: W / 2, y: 0, w: W / 2, h: H } : q === 2 ? { x: 0, y: 0, w: W, h: H / 2 } : { x: 0, y: H / 2, w: W, h: H / 2 }; rects.push(Object.assign({ warn: 0.75 - p * 0.05, live: 0.35, vx: 0, vy: 0 }, R)); } },
    };
    const spawners = o.enemies.map((e, i) => {
      const p = pows[i], styles = e.styles || (p >= 4 ? ['aimed', 'bars', 'slam'] : p >= 3 ? ['side', 'aimed', 'slam'] : p >= 2 ? ['rain', 'side'] : ['pebbles']);
      const S = { t: {}, dt: 0, cd(k, every) { every = every * Math.sqrt(o.enemies.length); S.t[k] = (S.t[k] == null ? GK.rand(0, every * 0.6) : S.t[k]) - S.dt; if (S.t[k] <= 0) { S.t[k] = every * GK.rand(0.8, 1.2); return true; } return false; } };
      return { e, run: (dt) => { S.dt = dt; styles.slice(0, Math.max(1, Math.min(styles.length, p - 1))).forEach((st) => PRIM[st](S, p)); } };
    });
    let drag = null; const keys = {};
    ui.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; ui.setPointerCapture(e.pointerId); e.preventDefault(); });
    ui.addEventListener('pointermove', (e) => { if (!drag) return; heart.x = GK.clamp(heart.x + (e.clientX - drag.x) * 1.2, heart.r, W - heart.r); heart.y = GK.clamp(heart.y + (e.clientY - drag.y) * 1.2, heart.r, H - heart.r); drag = { x: e.clientX, y: e.clientY }; });
    ui.addEventListener('pointerup', () => (drag = null));
    const kd = (e) => { keys[e.key] = e.type === 'keydown'; }; window.addEventListener('keydown', kd); window.addEventListener('keyup', kd);
    const hitHeart = (e) => {
      if (inv > 0) return;
      const floor = o.spar ? 15 : 0; let d = dmgOf(e); if (F.hp() - d < floor) d = Math.max(0, F.hp() - floor);
      F.setHp(F.hp() - d); taken += d; inv = 0.85; ui.querySelector('.dhp').textContent = F.hp();
      ui.classList.remove('hurt'); void ui.offsetWidth; ui.classList.add('hurt'); GK.emit('sfx', 'bump');
      if (F.hp() <= floor) finish();
    };
    function finish() { if (over) return; over = true; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', kd); setTimeout(() => { ui.remove(); document.body.classList.remove('fighting'); done(Math.round(taken)); }, 350); }
    function frame(now) {
      if (over) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (pre > 0) pre -= dt; else { t += dt; inv = Math.max(0, inv - dt); }
      const ks = 150 * dt; if (keys.ArrowLeft) heart.x -= ks; if (keys.ArrowRight) heart.x += ks; if (keys.ArrowUp) heart.y -= ks; if (keys.ArrowDown) heart.y += ks;
      heart.x = GK.clamp(heart.x, heart.r, W - heart.r); heart.y = GK.clamp(heart.y, heart.r, H - heart.r);
      if (pre <= 0 && t < dur - 0.6) spawners.forEach((s) => { const n0 = bullets.length, r0 = rects.length; s.run(dt); for (let i = n0; i < bullets.length; i++) bullets[i].owner = s.e; for (let i = r0; i < rects.length; i++) rects[i].owner = s.e; });
      for (const b of bullets) {
        b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.bounce) { if (b.x < b.r || b.x > W - b.r) b.vx *= -1; if (b.y < b.r || b.y > H - b.r) b.vy *= -1; }
        if (Math.hypot(b.x - heart.x, b.y - heart.y) < b.r + heart.r * 0.6) { b.life = 0; hitHeart(b.owner || o.enemies[0]); }
      }
      for (const r of rects) {
        if (r.warn != null) { if (r.warn > 0) r.warn -= dt; else r.live -= dt; }
        r.x += r.vx * dt; r.y += r.vy * dt;
        if ((r.warn == null || r.warn <= 0) && heart.x > r.x && heart.x < r.x + r.w && heart.y > r.y && heart.y < r.y + r.h) hitHeart(r.owner || o.enemies[0]);
      }
      for (let i = bullets.length - 1; i >= 0; i--) { const b = bullets[i]; if (b.life <= 0 || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) bullets.splice(i, 1); }
      for (let i = rects.length - 1; i >= 0; i--) { const r = rects[i]; if ((r.live != null && r.live <= 0) || r.x > W + 30 || r.x + r.w < -30 || r.y > H + 30 || r.y + r.h < -30) rects.splice(i, 1); }
      x.clearRect(0, 0, W, H); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      for (const r of rects) { const act = r.warn == null || r.warn <= 0; if (!act) { x.strokeStyle = 'rgba(255,70,70,' + (0.5 + 0.5 * Math.sin(t * 30)) + ')'; x.lineWidth = 2; x.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); x.fillStyle = 'rgba(255,60,60,0.12)'; x.fillRect(r.x, r.y, r.w, r.h); } else { x.fillStyle = r.col || '#ffffff'; x.fillRect(r.x, r.y, r.w, r.h); } }
      for (const b of bullets) { x.fillStyle = b.col; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill(); }
      if (!(inv > 0 && Math.floor(t * 16) % 2)) { x.fillStyle = '#ff2a3a'; const hx = heart.x, hy = heart.y, s = heart.r; x.beginPath(); x.moveTo(hx, hy + s); x.bezierCurveTo(hx - s * 1.6, hy - s * 0.1, hx - s * 0.7, hy - s * 1.3, hx, hy - s * 0.35); x.bezierCurveTo(hx + s * 0.7, hy - s * 1.3, hx + s * 1.6, hy - s * 0.1, hx, hy + s); x.fill(); }
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3);
      if (pre > 0) { const n = Math.ceil(pre), f = pre - Math.floor(pre); x.save(); x.globalAlpha = 0.35 + 0.65 * f; x.fillStyle = '#fff'; x.font = `900 ${Math.round(58 + 26 * f)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), W / 2, H * 0.4); x.restore(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = '700 12px sans-serif'; x.textAlign = 'center'; x.fillText('get ready…', W / 2, H * 0.4 + 46); }
      ui.querySelector('.dtime i').style.width = Math.max(0, 100 - t / dur * 100) + '%';
      if (t >= dur) { finish(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})(window.GK);
