// Gakusei — THE SIDELINE: the bench is a real place now.
//  • Bench players sit on their bench (you can see them), the COACHES stand in their coaching boxes (Riko for Seirin, the
//    canon coaches for the others), and a REFEREE runs the floor — he follows the play, signals his calls, and charges
//    in to break up fights.
//  • SUBSTITUTIONS happen at dead balls, like real basketball: the sub runs on from the bench, the player coming out
//    walks off and sits down. To go out yourself you WALK to your bench and talk to the coach (Ⓐ near the bench) — or the
//    coach calls you over first ("Kagami-kun! Here!"). On the bench, Ⓐ talks to the coach and your bench mates.
//  • When the game ENDS: the buzzer, most players stop (some a beat later), the winners celebrate and their bench
//    floods the court, the losers trudge back to their bench — then the final screen.
'use strict';
(function (GK) {
  const SL = (GK.sideline = {});
  const C = GK.COURT, R = () => GK.render, S = GK.sprites;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  // court (u across, v along) ↔ world (x, y)
  const toXY = (u, v) => (R().flip ? { x: C.L - v, y: u } : { x: v, y: C.W - u });
  SL.toXY = toXY;
  SL.seat = (t, i) => toXY(-2.7, (t.i === 0 ? 17.5 : 4) + 0.55 + i * 1.05);
  SL.coachSpot = (t) => toXY(-1.45, t.i === 0 ? 21.4 : 6.6);
  const towardCourt = () => Math.atan2(toXY(5, 14).y - toXY(-2, 14).y, toXY(5, 14).x - toXY(-2, 14).x);
  // ---------------------------------------------------------------- the people on the sideline
  function coachFor(m, t) {
    if (t.i === 0 && GK.hud.COACH) { const c = GK.hud.COACH; return { id: 'coach0', name: c.name, look: Object.assign({}, c.look), persona: c.persona }; }
    const staff = (GK.CANON_STAFF || []).find((s) => s.school === t.def.id || (t.def.school && s.school === t.def.school));
    if (staff) return { id: 'coach1', name: staff.name, persona: staff.persona, look: GK.lookWithEdits(staff.id, Object.assign({ outfit: staff.look.fem ? 'sailor' : null, jersey: '#2a2a32', trim: '#d8d8d8', shorts: '#2a2a32', num: '#2a2a32', n: '' }, staff.look)) };
    return { id: 'coach1', name: `${t.def.short || 'Their'} coach`, persona: 'the opposing head coach; serious, shouts instructions', look: { skin: '#e8b48a', hair: '#3a3a3a', hairStyle: 'neat', eye: '#2a1c14', glasses: true, h: 176, outfit: null, jersey: '#2a2a32', trim: '#d8d8d8', shorts: '#2a2a32', num: '#2a2a32', n: '' } };
  }
  SL.init = function (m) {
    const ref = { id: 'ref', name: 'Referee', persona: 'the game\'s referee: strict, neutral, few words; hands out technical fouls for dissent or violence', look: { skin: '#e8b48a', hair: '#2a2a2a', hairStyle: 'short', eye: '#2a1c14', h: 178, jersey: '#a8aeb6', trim: '#151517', shorts: '#151517', num: '#151517', n: '', shoe: '#151517', sock: '#151517' } };
    m.side = { coaches: m.teams.map((t) => Object.assign(coachFor(m, t), { team: t })), ref, q: [], call: null, done: false };
    for (const o of m.side.coaches.concat([ref])) { S.lookKey(o.look); Object.assign(o, { x: 0, y: 0, face: 0, anim: 0, speed: 0 }); }
    m.side.coaches.forEach((c) => { const s = SL.coachSpot(c.team); c.x = s.x; c.y = s.y; c.face = towardCourt(); });
    const r0 = toXY(C.W + 0.8, C.L / 2); ref.x = r0.x; ref.y = r0.y;
    // the people who came to watch (story: friends you invited, curious students, whoever was at the court)
    m.side.fans = (m.settings.fans || []).slice(0, 10).map((f, i, all) => { const v = C.L / 2 + (i - (all.length - 1) / 2) * 1.5 + GK.rand(-0.2, 0.2), s0 = toXY(C.W + 2.2 + (i % 2) * 0.6, v); const o = Object.assign({ x: s0.x, y: s0.y, face: Math.atan2(toXY(C.W - 3, v).y - s0.y, toXY(C.W - 3, v).x - s0.x), anim: 0, speed: 0, fan: true }, f, { look: Object.assign({}, f.look) }); S.lookKey(o.look); return o; });
    for (const t of m.teams) t.bench.forEach((p, i) => { const s = SL.seat(t, i); p.x = s.x; p.y = s.y; p.face = towardCourt(); p.vx = p.vy = 0; });
    // the ref reacts: calls, fights
    const w0 = m.ref.whistle.bind(m.ref);
    m.ref.whistle = function (text, sub) { w0(text, sub); ref.bubble = { text: text.length > 16 ? text.slice(0, 16) + '…' : text, t: 1.6 }; ref.signalT = 1.2; };
  };
  SL.fight = function (m, x, y) { if (m && m.side) m.side.ref.rush = { x, y, t: 6 }; if (m && m.side) m.side.ref.bubble = { text: GK.pick(['BREAK IT UP!', 'HEY! STOP!', 'ENOUGH!']), t: 2 }; };
  // ---------------------------------------------------------------- subs at dead balls
  SL.queue = function (m, out, inn, why) { if (!m.side) return m.substitute(out, inn, why); if (m.phase !== 'live') return m.substitute(out, inn, why); m.side.q.push({ out, inn, why }); GK.emit('toast', `🔄 ${nm(inn)} checks in at the next dead ball`, 1.8); return true; };
  // ---------------------------------------------------------------- per frame
  SL.tick = function (m, dt) {
    const sd = m.side; if (!sd) return;
    for (const f of sd.fans || []) { if (f.bubble && (f.bubble.t -= dt) <= 0) f.bubble = null; if (f.hopT > 0) { f.hopT -= dt; f.anim = (f.anim || 0) + dt * 8; f.speed = 1.2; } else f.speed = 0; }
    // waiting subs go in when play stops
    if (sd.q.length && m.phase !== 'live') { const q = sd.q.splice(0); q.forEach((s) => { if (s.out.team.onCourt.includes(s.out) && s.out.team.bench.includes(s.inn)) m.substitute(s.out, s.inn, s.why); }); }
    // the coach called you over: you walked to the bench (or play stopped long enough) → you sit
    if (sd.call && m.user && !m.user.benched) {
      const c = sd.coaches[m.user.team.i], near = GK.dist(m.user, c) < 3.2;
      sd.call.t += dt; if (sd.call.t > 3 && !sd.call.shout) { sd.call.shout = true; c.bubble = { text: GK.pick([`${m.user.d.name === 'You' ? 'You' : 'Hey'}! Over here!`, 'Come here. Now.', 'Bench. Let\'s go!']), t: 2 }; }
      if (m.phase !== 'live' && (near || sd.call.t > 14)) { const why = sd.call.why; sd.call = null; SL.benchNow(m, why); }
    }
    if (sd.wantIn && m.user && m.user.benched && m.phase !== 'live') { sd.wantIn = false; SL.unbenchNow(m); }
    // bench players: walking back to their seat, or sitting
    const tc = towardCourt();
    for (const t of m.teams) t.bench.forEach((p, i) => {
      const s = SL.seat(t, i), d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d > 0.08) { const v = Math.min(d, 2.6 * dt); p.vx = (s.x - p.x) / d * 2.6; p.vy = (s.y - p.y) / d * 2.6; p.x += (s.x - p.x) / d * v; p.y += (s.y - p.y) / d * v; p.face = Math.atan2(s.y - p.y, s.x - p.x); p.anim = (p.anim || 0) + dt * 4; }
      else { p.face = tc; p.vx = p.vy = 0; }
      if (p.bubble && (p.bubble.t -= dt) <= 0) p.bubble = null;
    });
    // the coaches pace their box; the ref follows the play from the far sideline
    for (const c of sd.coaches) {
      const s = SL.coachSpot(c.team), sway = Math.sin(m.time * 0.4 + c.team.i * 2) * 0.9, tx = s.x + (R().flip ? 0 : sway) * (R().flip ? 0 : 1) + (R().flip ? sway : 0) * 0, ty = s.y;
      const goal = toXY(-1.45, (c.team.i === 0 ? 21.4 : 6.6) + sway);
      step(c, goal.x, goal.y, 1.2, dt); if (c.speed < 0.1) c.face = tc;
      if (c.bubble && (c.bubble.t -= dt) <= 0) c.bubble = null;
      if (m.phase === 'live' && Math.random() < dt * 0.08 && !c.bubble) c.bubble = { text: GK.pick(['DEFENSE!', 'Move the ball!', 'Box out!', 'Hands up!', 'Run the play!', 'Talk to each other!']), t: 1.6 };
    }
    const ref = sd.ref;
    if (ref.rush && (ref.rush.t -= dt) > 0) step(ref, ref.rush.x + 0.9, ref.rush.y + 0.4, 6.2, dt);
    else { ref.rush = null; const b = m.ball, bv = GK.render.uv(b.x, b.y).v, g = toXY(C.W + 0.75, GK.clamp(bv + (m.poss === 0 ? -3 : 3) * (R().flip ? -1 : 1), 2, C.L - 2)); step(ref, g.x, g.y, m.phase === 'live' ? 4.5 : 2.5, dt); if (ref.speed < 0.2) ref.face = Math.atan2(b.y - ref.y, b.x - ref.x); }
    if (ref.bubble && (ref.bubble.t -= dt) <= 0) ref.bubble = null;
    if (ref.signalT > 0) ref.signalT -= dt;
  };
  function step(o, tx, ty, v, dt) {
    const d = Math.hypot(tx - o.x, ty - o.y);
    if (d > 0.12) { const s = Math.min(d, v * dt); o.x += (tx - o.x) / d * s; o.y += (ty - o.y) / d * s; o.face = Math.atan2(ty - o.y, tx - o.x); o.speed = v; o.anim = (o.anim || 0) + dt * (2 + v); }
    else o.speed = 0;
  }
  // ---------------------------------------------------------------- you, the bench, the coach
  SL.nearBench = function (m) { const u = m && m.user; if (!u || !m.side) return false; if (u.benched) return true; const c = m.side.coaches[u.team.i]; return GK.dist(u, c) < 3.4 || u.team.bench.some((p) => GK.dist(u, p) < 2.2); };
  // the coach wants you out: he calls you first (unless you can't stand)
  SL.requestOut = function (m, why) {
    const urgent = why === 'fainted' || why === 'ejected' || why === 'hurt';
    if (!m.side || urgent || m.phase !== 'live') return SL.benchNow(m, why);
    if (why === 'rest') { m.side.call = { why, t: 3, shout: true }; GK.emit('toast', '🪑 You sit at the next dead ball', 1.8); return; } // you asked: you go out when play stops
    if (!m.side.call) { m.side.call = { why, t: 0 }; const c = m.side.coaches[m.user.team.i]; c.bubble = { text: GK.pick(['Come here!', 'Bench! Now!', 'Over here, you!']), t: 2.2 }; GK.emit('toast', `📣 ${c.name} is calling you to the bench`, 2.6); }
  };
  SL.requestIn = function (m) { if (!m.side || m.phase !== 'live') return SL.unbenchNow(m); m.side.wantIn = true; GK.emit('toast', 'You check in at the next dead ball', 1.8); };
  SL.benchNow = null; SL.unbenchNow = null; // set by game.js (the real thing)
  // ---------------------------------------------------------------- drawing (called from the renderer)
  SL.drawables = function (m) {
    const sd = m.side; if (!sd) return [];
    const out = [];
    for (const t of m.teams) for (const p of t.bench) out.push({ bench: p });
    for (const c of sd.coaches) out.push({ ext: c });
    out.push({ ext: sd.ref });
    for (const f of sd.fans || []) out.push({ ext: f });
    return out;
  };
  const cvs = new Map();
  SL.drawExt = function (ctx, m, o, proj, viewOf) {
    let cv = cvs.get(o); if (!cv) { cv = S.mk(S.CW, S.CH)[0]; cvs.set(o, cv); }
    const vw = viewOf(o), signal = o.signalT > 0;
    const rig = S.compose(cv, o.look, { view: vw.view, pose: signal ? 'shoot' : o.speed > 0.3 ? 'run' : 'idle', t: m.time + (o.x || 0), phase: (o.anim || 0) * Math.PI / 2.4, stride: GK.clamp(o.speed / 4, 0, 1), aim: -Math.PI / 2 });
    const s = proj(o.x, o.y, 0), hs = 1 + ((o.look.h || 175) - 182) / 420, X = Math.round(s.x), Y = Math.round(s.y);
    ctx.fillStyle = 'rgba(30,15,5,0.3)'; ctx.beginPath(); ctx.ellipse(X, Y, 6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(X, Y); ctx.scale((vw.flip ? -1 : 1) * hs, hs); ctx.drawImage(cv, -S.FX, -S.FY); ctx.restore();
    if (o.id === 'ref' && o.look) { ctx.fillStyle = 'rgba(20,20,24,0.55)'; for (let k = -5; k <= 4; k += 3) ctx.fillRect(X + k, Y + Math.round(rig.top * hs) + 7, 1, 7); } // the stripes
    if (o.bubble) { ctx.font = 'bold 7px sans-serif'; const tw = ctx.measureText(o.bubble.text).width + 6, by = Y + Math.round(rig.top * hs) - 12; ctx.fillStyle = o.id === 'ref' ? '#151517' : '#fff8e0'; ctx.fillRect(X - tw / 2, by, tw, 10); ctx.fillStyle = o.id === 'ref' ? '#fff' : '#1a1a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.bubble.text, X, by + 5); }
  };
  // ---------------------------------------------------------------- the end of the game
  SL.final = function (m) {
    if (!m.side || m.side.done) return; m.side.done = true;
    const win = m.teams[0].score === m.teams[1].score ? null : m.teams[0].score > m.teams[1].score ? m.teams[0] : m.teams[1];
    m.post = { t: 0, win };
    for (const t of m.teams) {
      const won = t === win, star = t.onCourt.slice().sort((a, b) => b.st.pts - a.st.pts)[0];
      t.onCourt.forEach((p) => { p.post = { delay: GK.rand(0.1, 1.1), won, star: won ? star : null, home: SL.seat(t, GK.randi(0, 3)) }; });
      if (won) t.bench.forEach((p) => { p.post = { delay: GK.rand(0.5, 1.4), won: true, star, bench: true }; });
    }
  };
  // called every frame once the game is over (the match step is otherwise frozen)
  SL.postTick = function (m, dt) {
    const P = m.post; if (!P) return; P.t += dt;
    const movers = m.players.concat(P.win ? P.win.bench : []);
    for (const p of movers) {
      const o = p.post; if (!o) continue;
      if (P.t < o.delay) { p.x += (p.vx || 0) * dt * 0.6; p.y += (p.vy || 0) * dt * 0.6; p.vx = (p.vx || 0) * 0.9; p.vy = (p.vy || 0) * 0.9; continue; }
      if (o.won) {
        const c = o.star && o.star !== p ? o.star : null, tx = c ? c.x + Math.cos(p.id.length) * 1.1 : p.x, ty = c ? c.y + Math.sin(p.id.length) * 0.9 : p.y;
        moveTo(p, tx, ty, o.bench ? 5 : 3.5, dt);
        if (p.speed < 0.3 && !p.celeb) { p.celeb = true; p.say && p.say(GK.pick(['YEAAAH!!', 'WE DID IT!', '*high-five*', 'LET\'S GOOO!', '*jumps on ' + (c ? nm(c) : 'everyone') + '*']), 2.2); }
        if (p.speed < 0.3) { p.z = Math.max(0, Math.abs(Math.sin((P.t + p.id.length) * 6)) * 0.35); }
      } else if (o.home) {
        moveTo(p, o.home.x + GK.rand(-0.1, 0.1), o.home.y, 1.4, dt);
        if (!p.sulk && P.t > o.delay + 0.8) { p.sulk = true; if (Math.random() < 0.4 && p.say) p.say(GK.pick(['…', 'Damn it…', '*stares at the floor*', 'Next time.']), 2); }
      }
    }
  };
  function moveTo(p, tx, ty, v, dt) { const d = Math.hypot(tx - p.x, ty - p.y); if (d > 0.15) { const s = Math.min(d, v * dt); p.vx = (tx - p.x) / d * v; p.vy = (ty - p.y) / d * v; p.x += (tx - p.x) / d * s; p.y += (ty - p.y) / d * s; p.face = Math.atan2(ty - p.y, tx - p.x); p.anim = (p.anim || 0) + dt * (2 + v); } else { p.vx = p.vy = 0; } }
  // the stands react
  GK.on('score', (e) => {
    const m = GK.match; if (!m || !m.side || !(m.side.fans || []).length || !e || !e.team) return;
    const mine = e.team === m.teams[0];
    for (const f of m.side.fans) {
      if (mine) { f.hopT = 1.2; if (Math.random() < 0.35) f.bubble = { text: GK.pick(e.s && e.s.user ? ['NICE!!', 'Go go go!', 'WHOA!', 'That\'s my friend!'] : ['Yeah!', 'Nice!', 'Go Seirin!', 'Again!']), t: 1.6 }; }
      else if (Math.random() < 0.15) f.bubble = { text: GK.pick(['Ugh…', 'Come on!', 'Defense!!']), t: 1.4 };
    }
  });
})(window.GK);
