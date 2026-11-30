// Gakusei — the match: setup (1v1 … 5v5), the fixed-step loop, collisions & contact, substitutions,
// the Zone, the camera and all world rendering (pixel buffer, reflections, shadows, cones, effects).
'use strict';
(function (GK) {
  const C = GK.COURT, V = GK.view, S = GK.sprites;

  // ================================================================ match setup
  GK.newMatch = function (opts) {
    const n = GK.clamp(opts.mode || 5, 1, 5), diff = opts.difficulty || 'normal';
    const homeAll = GK.ROSTER_HOME.map((d) => JSON.parse(JSON.stringify(d)));
    const awayAll = GK.makeOpponents(opts.seed);
    const dShift = diff === 'easy' ? -7 : diff === 'hard' ? 6 : 0;
    awayAll.forEach((d) => { for (const k in d.r) if (k !== 'height') d.r[k] = GK.clamp(d.r[k] + dShift, 10, 97); d.brain.iq = GK.clamp(d.brain.iq + dShift / 60, 0.1, 0.95); });
    const pickN = (all, wanted) => { const on = []; wanted.forEach((pos) => { const p = all.find((d) => !on.includes(d) && (d.pos === pos || (pos === 'ANY' && !d.user))); if (p) on.push(p); }); return on; };
    const homeOrder = { 1: ['SF'], 2: ['SF', 'PG'], 3: ['SF', 'PG', 'C'], 4: ['SF', 'PG', 'SG', 'C'], 5: ['SF', 'PG', 'SG', 'PF', 'C'] }[n];
    const awayOrder = { 1: ['SF'], 2: ['PG', 'SF'], 3: ['PG', 'SF', 'C'], 4: ['PG', 'SG', 'SF', 'C'], 5: ['PG', 'SG', 'SF', 'PF', 'C'] }[n];
    const homeOn = pickN(homeAll, homeOrder.map((p, i) => (i === 0 ? 'SF' : p))); if (!homeOn[0].user) homeOn.unshift(homeAll[0]);
    const homeStart = [homeAll.find((d) => d.user)].concat(homeOn.filter((d) => !d.user)).slice(0, n);
    const awayStart = pickN(awayAll, awayOrder).slice(0, n);

    const m = {
      settings: opts, teamSize: n, period: 1, clock: (opts.minutes || 2) * 60, shotClock: 24, time: 0, poss: -1,
      phase: 'dead', deadT: 1.2, next: { type: 'tip' }, log: [], events: [], fx: [], floats: [], netT: [0, 0], shake: 0, slow: 1, slowT: 0,
      cam: { x: C.L / 2, y: C.W / 2 }, autoplay: !!opts.autoplay, userIdleT: 0, userBenchT: 0, contactCd: new Map(),
    };
    const mkTeam = (i, def, attack, all, start) => {
      const t = { i, def, attack, score: 0, fouls: 0, timeouts: 2, run: 0 };
      t.roster = all.map((d) => new GK.Player(d, t));
      t.onCourt = t.roster.filter((p) => start.includes(p.d));
      t.bench = t.roster.filter((p) => !start.includes(p.d));
      return t;
    };
    m.teams = [mkTeam(0, GK.TEAMS.home, 1, homeAll, homeStart), mkTeam(1, GK.TEAMS.away, 0, awayAll, awayStart)];
    m.players = m.teams[0].onCourt.concat(m.teams[1].onCourt);
    m.user = m.teams[0].onCourt.find((p) => p.user);
    m.ball = new GK.Ball(); m.ref = new GK.Ref(m);
    m.substitute = (out, inn, why) => substitute(m, out, inn, why);
    m.benchUser = (why) => benchUser(m, why);
    m.unbenchUser = () => unbenchUser(m);
    GK.match = m;
    GK.ai.placeForTip(m);
    gymImg = GK.gym.build(GK.TEAMS.home, GK.TEAMS.away);
    GK.emit('match', m);
    return m;
  };

  function substitute(m, out, inn, why) {
    const t = out.team; if (!t.onCourt.includes(out) || !t.bench.includes(inn)) return false;
    inn.x = out.x; inn.y = out.y; inn.vx = inn.vy = 0; inn.state = 'free'; inn.z = 0; inn.man = out.man; inn.spotIdx = out.spotIdx; inn.ai = { t: 0 };
    if (m.ball.holder === out) m.ball.give(inn, 'inbound-hold');
    t.onCourt[t.onCourt.indexOf(out)] = inn; t.bench[t.bench.indexOf(inn)] = out;
    m.players = m.teams[0].onCourt.concat(m.teams[1].onCourt);
    m.players.forEach((p) => { if (p.man === out) p.man = inn; });
    if (m.inbounder === out) m.inbounder = inn;
    GK.ai.assign(m);
    const msg = `🔄 ${inn.user ? 'You' : inn.name} in for ${out.user ? 'you' : out.name}${why ? ' (' + why + ')' : ''}`;
    m.ref.log(msg.replace('🔄 ', 'Sub: '));
    if (t.i === 0) GK.emit('toast', msg);
    return true;
  }
  function benchUser(m, why) {
    const u = m.user, t = u.team;
    const sub = t.bench.filter((b) => !b.fouledOut && !b.cramp).sort((a, b) => b.stamina - a.stamina)[0];
    if (!sub) return;
    substitute(m, u, sub, why === 'lazy' ? 'coach\'s decision' : 'exhausted');
    u.benched = true; m.userBenchT = why === 'lazy' ? 30 : 20; m.userBenchedFor = why; m.userIdleT = 0;
    m.events.push({ kind: 'benched', why, t: m.clock });
    GK.emit('coach', why === 'lazy' ? 'You\'re walking out there. Sit down and watch for a bit.' : 'You\'re running on empty. Catch your breath.');
  }
  function unbenchUser(m) {
    const u = m.user, t = u.team; if (!u.benched) return;
    const out = t.onCourt.slice().sort((a, b) => a.stamina - b.stamina)[0];
    u.benched = false; u.cramp = false;
    substitute(m, out, u, null);
    GK.emit('coach', 'Get back in there. Show me something.');
  }

  // ================================================================ events → effects
  GK.on('zone', (p) => {
    const m = GK.match; if (!m || p.zoneT > 0) return;
    p.zoneT = 16; p.adren = 100;
    m.slow = 0.35; m.slowT = 0.9;
    GK.emit('banner', { text: p.user ? 'ZONE' : `${p.name.replace(/ #\d+$/, '')} — ZONE`, sub: p.user ? 'ゾーン — everything slows down' : 'ゾーン', kind: 'zone' });
    GK.emit('sfx', 'zone');
    m.ref.log(`${p.user ? 'You enter' : p.name + ' enters'} the Zone`);
  });
  GK.on('cramp', (p) => { const m = GK.match; if (!m) return; p.say(p.user ? 'Ngh— my leg…' : GK.pick(['Ah— cramp…', 'My calf…!', 'I think I got a cramp…']), 2); m.events.push({ kind: 'cramp', who: p, t: m.clock }); if (p.user) GK.emit('banner', { text: 'CRAMP', sub: 'You pushed too hard — rest at a timeout', kind: 'ref' }); });
  GK.on('net', (side) => { if (GK.match) GK.match.netT[side] = 1; });
  GK.on('shake', (n) => { if (GK.match) GK.match.shake = Math.max(GK.match.shake, n); });
  GK.on('fx', (e) => { const m = GK.match; if (!m) return; for (let i = 0; i < (e.n || 4); i++) m.fx.push({ kind: e.kind, x: e.x + GK.rand(-0.2, 0.2), y: e.y + GK.rand(-0.1, 0.1), z: 0.05, vx: GK.rand(-0.8, 0.8), vy: GK.rand(-0.4, 0.4), vz: GK.rand(0.2, 0.8), t: 0, life: GK.rand(0.3, 0.6) }); });
  GK.on('score', ({ s }) => { const m = GK.match; s.team.onCourt.forEach((p) => { if (p !== s && !p.user && Math.random() < 0.3) p.say(GK.pick(GK.SHOUTS.nice), 1.1); }); if (s.user || m.teams[0] === s.team) m.floats.push({ text: '+' + (s.team.score - (s.team._last || 0)), x: s.x, y: s.y, t: 0, col: '#ffd84a' }); s.team._last = s.team.score; });

  // ================================================================ the loop
  let last = 0, acc = 0, gymImg = null;
  const STEP = 1 / 60;
  GK.loop = function (now) {
    requestAnimationFrame(GK.loop);
    const m = GK.match;
    const dtReal = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (!m) return;
    if (!GK.paused) {
      if (m.slowT > 0) { m.slowT -= dtReal; if (m.slowT <= 0) m.slow = 1; }
      acc += dtReal * m.slow;
      let steps = 0;
      while (acc >= STEP && steps < 5) { step(m, STEP); acc -= STEP; steps++; }
      if (steps === 5) acc = 0;
    }
    render(m, dtReal);
    GK.hud && GK.hud.frame(m, dtReal);
  };
  // test hook: run the simulation as fast as possible (no rendering)
  GK.simulate = function (secs) { const m = GK.match; for (let t = 0; t < secs; t += STEP) { if (m.phase === 'timeout') { if (m.teams.some((x) => x.i === 0) && document.querySelector('#modal.on')) { GK.hud.close(); } m.ref.resumeFromTimeout(); } step(m, STEP); if (m.phase === 'over') break; } };
  function step(m, dt) {
    if (m.phase === 'timeout' || m.phase === 'over') { updateFx(m, dt); return; }
    GK.input && GK.input.apply(m, dt);
    GK.ai.update(m, dt);
    m.possT = (m.possT || 0) + dt;
    for (const p of m.players) p.update(dt);
    for (const t of m.teams) for (const b of t.bench) { b.stamina = Math.min(100, b.stamina + dt * 1.6); b.lowT = 0; if (b.cramp && b.stamina > 90 && !b.user) b.cramp = Math.random() < 0.999; }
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

  // ================================================================ collisions & contact
  function collide(m, dt) {
    const P = m.players;
    for (const [k, v] of m.contactCd) { if (v <= m.time) m.contactCd.delete(k); }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j];
      if (a.benched || b.benched) continue;
      const ra = a.in.stance ? 0.4 : a.state === 'down' ? 0.45 : 0.3, rb = b.in.stance ? 0.4 : b.state === 'down' ? 0.45 : 0.3;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = ra + rb;
      if (d >= min || d === 0) continue;
      if (Math.abs(a.z - b.z) > 0.9) continue; // one is way up in the air
      const nx = dx / d, ny = dy / d;
      const vrel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; // >0: approaching
      // heavier / set players move less
      const wa = (a.r.strength + a.r.height * 0.3) * (a.setT > 0.25 ? 3 : 1) * (a.state === 'down' ? 4 : 1);
      const wb = (b.r.strength + b.r.height * 0.3) * (b.setT > 0.25 ? 3 : 1) * (b.state === 'down' ? 4 : 1);
      const over = min - d, sa = wb / (wa + wb), sb = wa / (wa + wb);
      a.x -= nx * over * sa; a.y -= ny * over * sa; b.x += nx * over * sb; b.y += ny * over * sb;
      if (vrel > 0) { a.vx -= nx * vrel * sa; a.vy -= ny * vrel * sa; b.vx += nx * vrel * sb; b.vy += ny * vrel * sb; }
      if (vrel > 2.0 && a.team !== b.team) {
        const key = a.id < b.id ? a.id + b.id : b.id + a.id;
        if (!m.contactCd.has(key)) { m.contactCd.set(key, m.time + 0.6); m.ref.contact(a, b, vrel); }
      }
    }
  }

  // ================================================================ camera
  function updateCamera(m, dt) {
    const u = m.user, ball = m.ball;
    const focus = u && !u.benched && !m.autoplay ? u : ball.holder || ball;
    const lead = u && !u.benched ? 0.3 : 0;
    const tx = focus.x + (ball.x - focus.x) * lead, ty = focus.y + (ball.y - focus.y) * lead;
    const k = 1 - Math.pow(0.02, dt);
    m.cam.x += (tx - m.cam.x) * k; m.cam.y += (ty - m.cam.y) * k;
  }

  // ================================================================ effects
  function updateFx(m, dt) {
    for (const f of m.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= (f.kind === 'spark' ? -0.5 : 2) * dt; }
    m.fx = m.fx.filter((f) => f.t < f.life);
    for (const f of m.floats) f.t += dt;
    m.floats = m.floats.filter((f) => f.t < 1.2);
    m.netT = m.netT.map((v) => Math.max(0, v - dt * 1.6));
    if (m.shake > 0) m.shake = Math.max(0, m.shake - dt * 12);
    // ambient particles: sweat when tired, sparks in the Zone
    for (const p of m.players) {
      if (p.stamina < 22 && p.speed > 3 && Math.random() < dt * 4) m.fx.push({ kind: 'sweat', x: p.x, y: p.y, z: p.height * 1.05, vx: GK.rand(-0.6, 0.6), vy: GK.rand(-0.3, 0.3), vz: GK.rand(0.5, 1.4), t: 0, life: 0.5 });
      if (p.zoneT > 0 && Math.random() < dt * 22) m.fx.push({ kind: 'spark', x: p.x + GK.rand(-0.3, 0.3), y: p.y + GK.rand(-0.1, 0.2), z: GK.rand(0, p.height), vx: 0, vy: 0, vz: GK.rand(0.6, 1.6), t: 0, life: 0.5 });
      if (p.zoneT > 0 || (p.rushT > 0 && p.speed > 6)) { p.trail = p.trail || []; p.trail.push({ x: p.x, y: p.y, z: p.z, t: 0.25, dir: p.dir(), pose: p.pose(), frame: p.frame }); }
      if (p.trail) { p.trail.forEach((t) => (t.t -= dt)); p.trail = p.trail.filter((t) => t.t > 0).slice(-6); }
    }
  }

  // ================================================================ rendering (into a small pixel buffer, scaled up crisp)
  const R = (GK.render = {});
  let cv = null, ctx = null;
  R.init = function (canvas) { cv = canvas; ctx = cv.getContext('2d'); R.resize(); window.addEventListener('resize', R.resize); };
  R.resize = function () {
    const W = window.innerWidth, H = window.innerHeight;
    const k = Math.max(1, Math.round(Math.min(H / 190, W / 330)));
    R.k = k; cv.width = Math.ceil(W / k); cv.height = Math.ceil(H / k);
    cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px';
    ctx.imageSmoothingEnabled = false;
  };
  const silCache = new WeakMap();
  function silhouette(img, col) {
    let c = silCache.get(img); if (c && c.col === col) return c.cv;
    const [s, x] = S.mk(img.width, img.height); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, img.width, img.height);
    silCache.set(img, { cv: s, col }); return s;
  }
  R.toScreen = (m, x, y, z = 0) => { const p = R.proj(m, x, y, z); return { x: p.x * R.k, y: p.y * R.k }; };
  R.proj = (m, x, y, z = 0) => {
    const P = V.P, vw = cv.width / P, vh = cv.height / P;
    const camX = GK.clamp(m.cam.x - vw / 2, V.X0, V.X1 - vw), camY = GK.clamp(m.cam.y - vh / 2 + 1.2, V.Y0, V.Y1 - vh);
    const sh = m.shake ? (Math.random() - 0.5) * m.shake : 0;
    return { x: (x - camX) * P + sh, y: (y - camY) * P - z * P * V.HZ + sh };
  };
  R.unproj = (m, sx, sy) => { const o = R.proj(m, 0, 0, 0); return { x: (sx / R.k - o.x) / V.P, y: (sy / R.k - o.y) / V.P }; };

  function render(m, dtReal) {
    if (!ctx || !gymImg) return;
    const P = V.P, proj = (x, y, z) => R.proj(m, x, y, z);
    ctx.fillStyle = '#1a1d22'; ctx.fillRect(0, 0, cv.width, cv.height);
    const o = proj(V.X0, V.Y0, 0);
    ctx.drawImage(gymImg, Math.round(o.x), Math.round(o.y));
    const ball = m.ball, players = m.players.filter((p) => !p.benched);

    // ---- floor reflections (the varnish is glossy) and shadows
    for (const p of players) {
      const img = S.player(p.look, p.dir() === 'right' || p.dir() === 'left' ? 'side' : p.dir(), p.pose() === 'down' ? 'idle' : p.pose(), p.frame);
      const s = proj(p.x, p.y, 0);
      ctx.save(); ctx.globalAlpha = 0.1; ctx.translate(Math.round(s.x), Math.round(s.y) + 1); ctx.scale(p.dir() === 'right' ? -1 : 1, -0.55);
      ctx.drawImage(img, -S.FX, -S.FY); ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const p of players) {
      const s = proj(p.x, p.y, 0), sz = 1 - Math.min(0.5, p.z * 0.4);
      ctx.fillStyle = 'rgba(30,15,5,0.32)'; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 6 * sz, 2.4 * sz, 0, 0, Math.PI * 2); ctx.fill();
    }
    { const s = proj(ball.x, ball.y, 0), sz = 1 / (1 + ball.z * 0.35); ctx.fillStyle = 'rgba(30,15,5,0.38)'; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 3 * sz, 1.3 * sz, 0, 0, Math.PI * 2); ctx.fill(); }

    // ---- aiming cones (steal / jump / dribble) on the floor — anyone's, but brightest for the user
    for (const p of players) {
      if (!p.cone) continue;
      const s = proj(p.x, p.y, 0), rr = p.cone.r * P;
      const col = p.cone.kind === 'steal' ? '255,90,70' : p.cone.kind === 'jump' ? '120,200,255' : '255,220,90';
      const g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, rr); g.addColorStop(0, `rgba(${col},0.05)`); g.addColorStop(1, `rgba(${col},${p.user ? 0.42 : 0.2})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, rr, p.cone.a - Math.PI / 4, p.cone.a + Math.PI / 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(${col},0.85)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, rr, p.cone.a - Math.PI / 4, p.cone.a + Math.PI / 4); ctx.stroke();
    }
    // ---- user marker ring, defensive assignment line
    const u = m.user;
    if (u && !u.benched) {
      const s = proj(u.x, u.y, 0);
      ctx.strokeStyle = 'rgba(255,216,74,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(s.x), Math.round(s.y), 8, 3.2, 0, 0, Math.PI * 2); ctx.stroke();
      if (!u.onOffense && u.man && m.phase === 'live') { const s2 = proj(u.man.x, u.man.y, 0); ctx.strokeStyle = 'rgba(255,216,74,0.25)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s2.x, s2.y); ctx.stroke(); ctx.setLineDash([]); }
    }

    // ---- y-sorted world: players, hoops, ball
    const items = players.map((p) => ({ y: p.y, p }));
    items.push({ y: C.hoopY - 0.01, hoop: 0 }, { y: C.hoopY - 0.01, hoop: 1 });
    const held = ball.holder;
    items.push({ y: held ? held.y + (held.dir() === 'up' ? -0.02 : 0.02) : ball.y, ball: true });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.hoop != null) { GK.gym.drawHoop(ctx, it.hoop, proj, m.netT[it.hoop]); continue; }
      if (it.ball) { drawBall(m, proj); continue; }
      drawPlayer(m, it.p, proj);
    }
    // ---- particles
    for (const f of m.fx) {
      const s = proj(f.x, f.y, f.z), a = 1 - f.t / f.life;
      ctx.fillStyle = f.kind === 'sweat' ? `rgba(150,210,255,${a})` : f.kind === 'spark' ? `rgba(140,230,255,${a})` : f.kind === 'whiff' ? `rgba(255,255,255,${a * 0.6})` : `rgba(230,200,160,${a * 0.7})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), f.kind === 'dust' ? 2 : 1, f.kind === 'spark' ? 2 : 1);
    }
    // ---- vignette
    const vg = ctx.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.45, cv.width / 2, cv.height / 2, cv.width * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
    if (u && u.zoneT > 0) { ctx.fillStyle = 'rgba(90,170,255,0.07)'; ctx.fillRect(0, 0, cv.width, cv.height); }
  }

  function drawPlayer(m, p, proj) {
    const d = p.dir(), side = d === 'left' || d === 'right', dirKey = side ? 'side' : d;
    const pose = p.pose();
    const s = proj(p.x, p.y, p.z), X = Math.round(s.x), Y = Math.round(s.y);
    // Zone / rush afterimages
    if (p.trail) for (const t of p.trail) {
      const ti = S.player(p.look, t.dir === 'left' || t.dir === 'right' ? 'side' : t.dir, t.pose === 'down' ? 'idle' : t.pose, t.frame), ts = proj(t.x, t.y, t.z);
      ctx.save(); ctx.globalAlpha = 0.25 * t.t / 0.25; ctx.translate(Math.round(ts.x), Math.round(ts.y)); if (t.dir === 'right') ctx.scale(-1, 1);
      ctx.drawImage(silhouette(ti, p.zoneT > 0 ? '#7ad0ff' : '#ffffff'), -S.FX, -S.FY); ctx.restore();
    }
    const img = S.player(p.look, dirKey, pose === 'down' ? 'idle' : pose, p.frame);
    ctx.save(); ctx.translate(X, Y);
    if (pose === 'down') { ctx.rotate(p.face > -Math.PI / 2 && p.face < Math.PI / 2 ? -Math.PI / 2 : Math.PI / 2); ctx.translate(S.SH * 0.35, 0); }
    if (d === 'right') ctx.scale(-1, 1);
    // zone aura: a cold blue outline
    if (p.zoneT > 0) { const sil = silhouette(img, '#5ab8ff'); ctx.globalAlpha = 0.65 + Math.sin(m.time * 20) * 0.2; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(sil, -S.FX + ox, -S.FY + oy); ctx.globalAlpha = 1; }
    ctx.drawImage(img, -S.FX, -S.FY);
    // gathered to shoot/pass: pulses white (that's your cue to contest)
    if (p.state === 'gather') { ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(p.pulse)); ctx.drawImage(silhouette(img, '#ffffff'), -S.FX, -S.FY); ctx.globalAlpha = 1; }
    if (p.invulnT > 0) { ctx.globalAlpha = 0.25; ctx.drawImage(silhouette(img, '#ffe27a'), -S.FX, -S.FY); ctx.globalAlpha = 1; }
    ctx.restore();
    // the user's release meter: a ring over the head while gathered
    if (p.user && p.state === 'gather') {
      const q = R.meterQ(p.meterT), hx = X, hy = Y - 38;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = q > 0.85 ? '#7cff8a' : q > 0.6 ? '#ffe27a' : '#ff8a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 5, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); ctx.stroke();
    }
    // tiny team-coloured marker for teammates so you can find them in traffic
    if (!p.user && p.team.i === 0 && m.teamSize > 1) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(X - 1, Y - 40 - Math.round(p.z * V.P * V.HZ * 0), 3, 1); }
  }
  // the release meter cycles up and down; the top is a perfect release
  R.meterQ = (t) => { const ph = (t / 1.05) % 2; return ph < 1 ? ph : 2 - ph; };

  function drawBall(m, proj) {
    const b = m.ball;
    for (let i = 0; i < b.trail.length; i++) { const t = b.trail[i], s = proj(t.x, t.y, t.z); ctx.fillStyle = `rgba(255,170,80,${0.08 + i * 0.03})`; ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); }
    const s = proj(b.x, b.y, b.z), r = 2.4 + Math.max(0, b.z - 1) * 0.55;
    const img = S.ball(r, Math.floor(b.spin));
    ctx.drawImage(img, Math.round(s.x - img.width / 2), Math.round(s.y - img.height / 2));
  }
})(window.GK);
