// Gakusei — SP MOVES: special moves on a button (the stars mostly have one; anyone in Quick play can pick one for
// themselves). Each has its own cooldown; in the Zone they're drastically stronger and come back twice as fast.
// Toggling one freezes the game for a beat: a cut-in with the player's face, the move's name, slow motion.
//   direct    Direct Pass       catch → instantly redirected, high-speed, un-interceptable, to an open teammate
//   nofly     No-Fly Zone       the whole paint is yours: any shot inside the key triggers an automatic high-jump block
//   mirror    Mirror Match      copy your man's best stat, his playstyle and his SP move for a while
//   logo      Logo Launch       your next shot ignores range and contests — from anywhere past half court
//   formless  Formless          mid-move: a sideways leap and a lightning release, accuracy from your shooting
//   ankle     Ankle Breaker     a sharp low crossover — every opponent near you hits the floor
//   meteor    Meteor Jam        a dunk from the free-throw line, flying over (and through) the paint
//   wall      Brick Wall & Roll an immovable screen that knocks defenders back, then a burst roll to the rim
//   press     Full-Court Press  you mirror the handler's every step with zero delay and drain him
//   tipout    Tip-Out Frenzy    near-instant re-jumps; offensive boards get tapped straight out to a shooter
'use strict';
(function (GK) {
  const C = GK.COURT, M = () => GK.match;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  const SP = (GK.SP = {
    direct: { name: 'Direct Pass', jp: 'ダイレクトパス', cd: 30, dur: 10, col: '#7ad0ff', ball: 'any', desc: 'The moment you touch the ball it\'s redirected — a high-speed, un-interceptable pass to an open teammate. Lasts a few seconds.' },
    nofly: { name: 'No-Fly Zone', jp: '飛行禁止区域', cd: 45, dur: 5, col: '#b07aff', ball: 'def', desc: 'Your reach covers the whole paint: any shot or dunk inside the key triggers an automatic high-jump block attempt.' },
    mirror: { name: 'Mirror Match', jp: '完全模倣', cd: 60, dur: 20, col: '#ffd84a', ball: 'any', desc: 'Lock onto the player you\'re guarding: copy his highest stat, his playstyle and his SP move for a while.' },
    logo: { name: 'Logo Launch', jp: '超長距離3P', cd: 60, dur: 12, col: '#5aff9a', ball: 'any', desc: 'Your next shot ignores range and contests: pull up from anywhere past half court with a sky-high arc.' },
    formless: { name: 'Formless', jp: '型のないシュート', cd: 60, dur: 0, col: '#3a6aff', ball: 'have', desc: 'Usable in the middle of any move: leap away sideways and fire with a lightning release; accuracy follows your shooting.' },
    ankle: { name: 'Ankle Breaker', jp: 'アンクルブレイク', cd: 45, dur: 0, col: '#ff3a3a', ball: 'have', desc: 'A sharp, low crossover that sends every opponent near you to the floor.' },
    meteor: { name: 'Meteor Jam', jp: '流星ダンク', cd: 45, dur: 6, col: '#ff8a2a', ball: 'have', desc: 'Take off from around the free-throw line and dunk over the paint, plowing through contact.' },
    wall: { name: 'Brick Wall & Roll', jp: '鉄壁スクリーン', cd: 30, dur: 6, col: '#c8a070', ball: 'off', desc: 'An immovable screen: defenders who run into it get knocked back. When it ends you burst toward the rim.' },
    press: { name: 'Full-Court Press', jp: 'オールコートプレス', cd: 40, dur: 8, col: '#ff5aa0', ball: 'def', desc: 'You lock onto the front of the CLOSEST opponent (not necessarily the ball handler) and drain him fast if he has the ball. How tightly depends on your DEFENCE — at 100 nothing shakes you off (rushes, dashes, crossovers): every shot is contested.' },
    tipout: { name: 'Tip-Out Frenzy', jp: 'ティップアウト', cd: 40, dur: 10, col: '#9aff5a', ball: 'any', desc: 'Near-instant jump recovery; offensive rebounds get tapped straight out to a teammate on the perimeter.' },
  });
  GK.SP_KEYS = Object.keys(SP);
  // which special playstyle tends to come with which SP (for generated teams)
  GK.SP_OF_PS = { phantom: 'direct', anchor: 'nofly', copycat: 'mirror', deep: 'logo', wild: 'formless', general: 'ankle', runner: 'meteor', wall: 'wall', lock: 'press', hustler: 'tipout' };
  const K = (GK.sp = {});
  const zone = (p) => p.zoneT > 0;
  const cdFor = (p, k) => SP[k].cd * (zone(p) ? 0.5 : 1);
  const durFor = (p, k) => SP[k].dur * (zone(p) ? 1.6 : 1);
  K.of = (p) => (p.spAlt && p.spOn === 'mirror' ? p.spAlt : p.d.sp) || null;
  // ---------------------------------------------------------------- can I use it right now?
  K.why = function (p, k) {
    const m = M(); if (!m || !k || !SP[k]) return 'No SP move';
    if (m.phase !== 'live') return 'Wait for live play';
    if (p.benched || p.state === 'down' || p.frzT > 0) return 'You can\'t right now';
    if ((p.spCd || 0) > 0 && !(p.spAlt === k && p.spOn === 'mirror' && !p.spAltUsed)) return `${SP[k].name}: ${Math.ceil(p.spCd)} s`;
    const s = SP[k];
    if (s.ball === 'have' && !p.hasBall) return 'You need the ball';
    if (s.ball === 'def' && (p.onOffense || m.ball.holder && m.ball.holder.team === p.team)) return 'Only on defense';
    if (s.ball === 'off' && !p.onOffense) return 'Only on offense';
    if (k === 'mirror' && !mirrorTarget(p)) return 'Nobody to copy';
    return null;
  };
  const mirrorTarget = (p) => { const m = M(); return (p.man && !p.man.benched ? p.man : null) || m.players.filter((o) => o.team !== p.team && !o.benched).sort((a, b) => GK.dist(a, p) - GK.dist(b, p))[0]; };
  // ---------------------------------------------------------------- use it
  K.use = function (p, quiet) {
    const k = K.of(p), why = K.why(p, k);
    if (why) { if (p.user && !quiet) GK.emit('toast', why, 1.4); return false; }
    const m = M(), alt = p.spAlt === k && p.spOn === 'mirror' && k !== p.d.sp;
    if (alt) p.spAltUsed = true; else p.spCd = cdFor(p, k);
    p.spTrailT = Math.max(2.2, SP[k].dur ? 0 : 2.2);
    cut(p, k);
    switch (k) {
      case 'direct': case 'nofly': case 'press': case 'tipout': case 'wall':
        if (alt && p.spOn === 'mirror') p.spOn2 = k, p.spT2 = durFor(p, k); else { p.spOn = k; p.spT = durFor(p, k); }
        if (k === 'wall') { p.vx = p.vy = 0; p.in.stance = true; }
        if (k === 'tipout') p.jumpCd = 0;
        break;
      case 'mirror': mirrorOn(p); break;
      case 'logo': p.spArm = 'logo'; p.spArmT = durFor(p, k); if (!p.user && p.hasBall) { p.gather(); p.shotQ = 0.85; } break;
      case 'formless': formless(p); break;
      case 'ankle': ankle(p); break;
      case 'meteor': if (!meteor(p)) { p.spArm = 'meteor'; p.spArmT = durFor(p, k); } break;
      default: if (K.use1Extra) K.use1Extra(p, k, alt); break;
    }
    if (k === 'press') p.pressOn = m.players.filter((o) => o.team !== p.team && !o.benched && o.state !== 'down').sort((a, b) => GK.dist(a, p) - GK.dist(b, p))[0] || null; // 0.10: the closest man, not the ball
    m.ref.log(`${nm(p)} — SP: ${SP[k].name}${zone(p) ? ' (Zone)' : ''}`); GK.memo('SP', p);
    return true;
  };
  const has = (p, k) => p.spOn === k || p.spOn2 === k;
  // the best Direct Pass target: someone it actually creates a shot for — not the guy who just passed it (unless he's
  // cutting to the rim), not a sideways swing to nowhere
  K.directTarget = function (p, from) {
    from = from || p._passFrom; const side = p.attackSide, me = C.distHoop(p.x, p.y, side);
    let best = null, bv = 0.7;
    for (const q of GK.ai.openTeammates(p)) {
      const o = q.p; if (o.benched || o.state === 'down') continue;
      const dh = C.distHoop(o.x, o.y, side), cutting = o.ai && o.ai.cut;
      let v = q.value * 1.1 + Math.min(q.openness, 4) * 0.12 + (dh < me - 1 ? 0.25 : 0) + (cutting ? 0.3 : 0) + (o.zoneT > 0 ? 0.3 : 0);
      if (o === from && !(cutting && dh < 3.5)) v -= 1.2; // giving it straight back helps nobody
      if (v > bv) { bv = v; best = o; }
    }
    return best;
  };
  K.has = has;
  // ---------------------------------------------------------------- the moves
  function mirrorOn(p) {
    const t = mirrorTarget(p); if (!t) return;
    const m = M(), GROUPS = { shoot: ['three', 'mid', 'finish', 'ft', 'pass'], speed: ['speed', 'accel', 'jump'], defence: ['perD', 'steal', 'block', 'intD'], handle: ['handle', 'pass'], physical: ['strength', 'rebound'] };
    p._mirror = { r: Object.assign({}, p.r), ps: p.d.playstyle, radar: Object.assign({}, p.radar) };
    const best = Object.entries(t.radar).sort((a, b) => b[1] - a[1])[0][0];
    const groups = zone(p) ? Object.keys(GROUPS) : [best]; // in the Zone: EVERYTHING he's better at
    groups.forEach((g) => GROUPS[g].forEach((k) => { p.r[k] = Math.max(p.r[k], t.r[k] + (zone(p) ? 3 : 0)); }));
    p.radar = GK.radarOf(p.r);
    if (t.d.playstyle) p.d.playstyle = t.d.playstyle;
    p.spAlt = t.d.sp || null; p.spAltUsed = false; p.spOn = 'mirror'; p.spT = durFor(p, 'mirror'); p.mirrorOf = t;
    p.say(GK.pick(['…Copied.', 'Thanks for the lesson.', 'Mine now.']), 1.6);
  }
  function mirrorOff(p) { if (!p._mirror) return; p.r = Object.assign(p.r, p._mirror.r); p.radar = p._mirror.radar; p.d.playstyle = p._mirror.ps; p._mirror = null; p.spAlt = null; p.mirrorOf = null; }
  function formless(p) {
    const m = M(), d = m.players.filter((o) => o.team !== p.team && !o.benched).sort((a, b) => GK.dist(a, p) - GK.dist(b, p))[0];
    const toHoop = Math.atan2(C.hoopY - p.y, C.hoopX[p.attackSide] - p.x);
    let side = toHoop + Math.PI / 2; if (d && Math.cos(GK.angDiff(side, Math.atan2(d.y - p.y, d.x - p.x))) > 0) side += Math.PI; // away from him
    p.rushT = 0; p.dashT = 0; p.steps = 0; p.stepAcc = 0;
    if (p.state !== 'gather') p.gather();
    p.steps = 0; p.fadeAng = side; p.fadeAt = m.time; p._spShot = 'formless';
    p.shoot(p.user ? 0.95 : 0.85);
  }
  function ankle(p) {
    const m = M(), R = zone(p) ? 4.6 : 3.2;
    const near = m.players.filter((o) => o.team !== p.team && !o.benched && o.state !== 'down' && GK.dist(o, p) < R);
    near.forEach((o) => { o.knockDown(zone(p) ? 1.8 : 1.3); o.dizzy = true; GK.memo('ANK', p, o); GK.zoneEvent && GK.zoneEvent(p, 'drop', o); });
    p.invulnT = Math.max(p.invulnT, 0.9); p.boostT = Math.max(p.boostT || 0, 1);
    if (p.dribbling) p.dribbleMove && (p.moveCd = 0, p.invAt = -99, p.dribbleMove(Math.atan2(C.hoopY - p.y, C.hoopX[p.attackSide] - p.x) + (Math.random() < 0.5 ? 0.9 : -0.9)));
    if (near.length) { GK.emit('banner', { text: 'ANKLES!', sub: `${nm(p)} drops ${near.length > 1 ? near.length + ' defenders' : nm(near[0])}`, kind: 'big' }); GK.emit('crowd', 'ooh'); m.ref.log(`${nm(p)} breaks the ankles of ${near.map(nm).join(', ')}`); p.addAdren(18); }
  }
  // the special dunk: a long flight from around the free-throw line
  function meteor(p) {
    const side = p.attackSide, d = C.distHoop(p.x, p.y, side);
    if (!p.hasBall || d > (zone(p) ? 7.6 : 6.8) || d < 1.2) return false;
    const a = Math.atan2(C.hoopY - p.y, C.hoopX[side] - p.x);
    p.dribbling = false; p.pickedUp = true; p.held = false; p.feintT = 0; p.shotQ = 0.95;
    p.state = 'layup'; p.stateT = 0; p.dunk = true; p.face = a; p._spShot = 'meteor'; p.released = false;
    p.startJump(p.jumpH() * 1.75);
    const sp = (d - 0.5) / (p.jmp.up * 0.92);
    p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.meteorT = p.jmp.up + p.jmp.down;
    p.spArm = null; p.exert(6, 'jump');
    GK.emit('fx', { kind: 'dust', x: p.x, y: p.y, n: 10, spd: 2 }); GK.emit('kick', 1.6);
    return true;
  }
  // ---------------------------------------------------------------- per frame (called from Player.update)
  K.tick = function (p, dt) {
    const m = M(); if (!m) return;
    if (p.spCd > 0) p.spCd = Math.max(0, p.spCd - dt);
    if (p.meteorT > 0) p.meteorT -= dt;
    if (p.spArmT > 0) { p.spArmT -= dt; if (p.spArmT <= 0) p.spArm = null; }
    if (p.spT2 > 0) { p.spT2 -= dt; if (p.spT2 <= 0) p.spOn2 = null; }
    if (p.spT > 0) {
      p.spT -= dt;
      if (p.spT <= 0) {
        if (p.spOn === 'mirror') mirrorOff(p);
        if (p.spOn === 'wall') { p.boostT = Math.max(p.boostT || 0, 2.4); p.in.stance = false; if (!p.user && p.ai) p.ai.rollT = m.time + 2.4; GK.emit('toast', p.user ? 'ROLL! — burst to the rim' : '', 1); }
        p.spOn = null;
      }
    }
    if (m.phase !== 'live') return;
    // who passed it to me (Direct Pass won't just bounce it back to him)
    { const f = m.ball.flight; if (f && f.kind === 'pass' && f.to === p && f.from) p._passFrom = f.from; }
    // Direct Pass: the ball doesn't stay — it goes where it creates a shot
    if (has(p, 'direct') && p.hasBall && (p.state === 'free' || p.state === 'gather') && !p._directDone) {
      const pick = p.user && GK.input && GK.input.target && !GK.input.target.benched ? GK.input.target : K.directTarget(p);
      if (pick) { p._spPass = true; p._directDone = true; p.passTo(pick, false, 1); GK.emit('fx', { kind: 'spark', x: p.x, y: p.y, z: 1.2, n: 6, spd: 2 }); }
      // nobody worth it right now: he just plays it like a normal possession
    }
    if (!p.hasBall) p._directDone = false;
    // the Brick Wall: planted
    if (has(p, 'wall')) { p.vx *= 0.2; p.vy *= 0.2; p.in.stance = true; p.setT = Math.max(p.setT, 1); }
    // Full-Court Press: glued on in front of him, draining him. How glued depends on DEFENCE, gradually: at 40 it's just
    // a steer, around 70 you hang on through most moves, at 100 you're locked in front no matter what (rushes, dashes,
    // crossovers, spin moves) — every shot is contested
    if (has(p, 'press')) {
      const h = p.pressOn && !p.pressOn.benched && p.pressOn.team !== p.team ? p.pressOn : null;
      if (h && h.team !== p.team && !h.benched) {
        const d = GK.dist(p, h);
        if (d < 2.2 && h.hasBall) h.exert((zone(p) ? 9 : 5) * dt, 'handle');
        const hp = C.hoop(p.defendSide), a = Math.atan2(hp.y - h.y, hp.x - h.x), fx = h.x + Math.cos(a) * 0.92 + GK.clamp(h.vx * 0.05, -0.3, 0.3), fy = h.y + Math.sin(a) * 0.92 + GK.clamp(h.vy * 0.05, -0.3, 0.3);
        const dx = fx - p.x, dy = fy - p.y, dd = Math.hypot(dx, dy) || 1;
        const steer = !p.user || !GK.input || !GK.input.stick || GK.input.stick.mag < 0.35;
        if (steer) { p.in.mx = dx / dd; p.in.my = dy / dd; p.in.mag = Math.min(1, dd * 2); p.in.sprint = dd > 1.2; p.in.stance = dd < 1.4; }
        const def = (p.radar && p.radar.defence) || 60, lock = Math.min(1, Math.pow(GK.clamp((def - 40) / 60, 0, 1), 1.6) * (zone(p) ? 1.3 : 1));
        if (lock > 0 && p.state !== 'down' && p.state !== 'jump' && p.z < 0.05 && (!(p.frzT > 0) || lock >= 0.999)) {
          if (lock >= 0.999) p.frzT = 0; // at 100 nothing shakes you off — not even a lost duel
          const k = lock >= 0.999 ? 1 : 1 - Math.pow(1 - lock, dt * 12);
          p.x += (fx - p.x) * k; p.y += (fy - p.y) * k; p.vx += (h.vx - p.vx) * k; p.vy += (h.vy - p.vy) * k;
          p.face = Math.atan2(h.y - p.y, h.x - p.x); p.in.stance = true; p.staggerT = Math.min(p.staggerT || 0, lock >= 0.999 ? 0 : p.staggerT || 0);
        }
      }
    }
    // Tip-Out Frenzy: re-jump instantly; an offensive board goes straight back out
    if (has(p, 'tipout')) {
      p.jumpCd = 0;
      if (p.hasBall && p._tipOut) {
        p._tipOut = false;
        const out = GK.ai.openTeammates(p).filter((q) => C.isThree(q.p.x, q.p.y, p.attackSide) || q.openness > 2).sort((a, b) => b.openness - a.openness)[0];
        if (out) { p._spPass = true; p.passTo(out.p, false, 0.8); GK.emit('banner', { text: 'TIP-OUT!', sub: nm(p), kind: 'ref' }); }
      }
      const f = m.ball.flight;
      if (!p.user && f && f.kind === 'shot' && !f.done && f.t > f.T * 0.6 && C.distHoop(p.x, p.y, f.side) < 3 && p.z < 0.05 && p.state === 'free') p.jump(Math.atan2(m.ball.y - p.y, m.ball.x - p.x));
    }
    // Meteor Jam armed: as soon as you're in range, you take off
    if (p.spArm === 'meteor' && p.hasBall && (p.state === 'free' || p.state === 'gather')) meteor(p);
    // the NPCs decide when to use theirs
    if (!p.user || m.autoplay) { p.spAiT = (p.spAiT || 0) - dt; if (p.spAiT <= 0) { p.spAiT = 0.5; ai(p, m); } }
  };
  // ---------------------------------------------------------------- when the NPCs pull theirs out
  function ai(p, m) {
    const k = K.of(p); if (!k || K.why(p, k)) return;
    const h = m.ball.holder, side = p.attackSide, d = p.hasBall ? C.distHoop(p.x, p.y, side) : 99;
    const def = m.players.filter((o) => o.team !== p.team && !o.benched).sort((a, b) => GK.dist(a, p) - GK.dist(b, p))[0];
    const dDef = def ? GK.dist(def, p) : 9, f = m.ball.flight, close = m.clock < 30 && Math.abs(m.teams[0].score - m.teams[1].score) <= 6;
    const eager = 0.35 + (p.zoneT > 0 ? 0.3 : 0) + (close ? 0.2 : 0);
    let go = false;
    switch (k) {
      case 'direct': go = ((f && f.kind === 'pass' && f.to === p && !f.free) || p.hasBall) && !!K.directTarget(p, f && f.kind === 'pass' && f.to === p ? f.from : null); break;
      case 'nofly': go = h && h.team !== p.team && C.distHoop(h.x, h.y, h.attackSide) < 4.5 && GK.dist(p, h) < 5; break;
      case 'mirror': go = p.man && p.man.radar && Object.values(p.man.radar).reduce((a, v) => a + v, 0) > Object.values(p.radar).reduce((a, v) => a + v, 0) + 25; break;
      case 'logo': go = p.hasBall && d > 7.5 && d < 15 && (dDef > 1.8 || m.shotClock < 6); break;
      case 'formless': go = p.hasBall && d < 9 && dDef < 1.3 && (p.dribbling || p.state === 'gather'); break;
      case 'ankle': go = p.hasBall && p.dribbling && m.players.filter((o) => o.team !== p.team && !o.benched && GK.dist(o, p) < 2.6).length >= 1; break;
      case 'meteor': go = p.hasBall && d < 6.6 && d > 3.2; break;
      case 'wall': go = p.onOffense && !p.hasBall && h && h.team === p.team && GK.dist(h, p) < 3.5 && p.in.stance; break;
      case 'press': go = h && h.team !== p.team && GK.dist(p, h) < 3 && !p.hasBall; break;
      case 'tipout': go = f && f.kind === 'shot' && !f.done && f.shooter.team === p.team && C.distHoop(p.x, p.y, f.side) < 4; break;
      case 'mirage': go = p.hasBall && d < 8.5 && dDef < 1.8 && (p.dribbling || p.state === 'gather'); break;
    }
    if (go && Math.random() < eager) K.use(p, true);
  }
  // ---------------------------------------------------------------- the cut-in: freeze, the face, the name
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  K.cut = (p, k) => cut(p, k); K.cdFor = cdFor; K.durFor = durFor;
  function cut(p, k) {
    const m = M(); if (!m || GK.simulating) return;
    const s = SP[k], col = s.col, z = zone(p);
    GK.cine('sp', p); GK.emit('sfx', 'sp'); GK.emit('kick', 1.6);
    m.spFlash = { col, t: 0.9, p }; m.spFreeze = 1.05; // the game holds still for the cut-in
    const old = document.getElementById('spCut'); if (old) old.remove();
    let src = ''; try { const pi = GK.pinfoGame(p.id); src = pi.portrait || GK.sprites.bust(Object.assign({}, p.look), null).toDataURL(); } catch (e) { /* no face */ }
    const el = h(`<div id="spCut" class="${p.team === m.user.team ? 'mine' : 'theirs'}${z ? ' zone' : ''}" style="--c:${col}"><div class="spBand"></div><div class="spLines"></div>${src ? `<img src="${src}">` : ''}<div class="spTxt"><small>${GK.esc(nm(p))}${z ? ' · ZONE' : ''}</small><b>${GK.esc(s.name)}</b><i>${GK.esc(s.jp)}</i></div></div>`);
    document.getElementById('game').appendChild(el);
    setTimeout(() => el.classList.add('out'), 1050); setTimeout(() => el.remove(), 1500);
  }
})(window.GK);
