// Gakusei — SP BAGS (0.10). An SP is now a bag of two skills on two buttons: SP1 (the classic move) and SP2.
//   Phantom    Direct Pass        · Misdirection     — vanish from the other team for 4 s; reappearing freezes whoever's close
//   Aegis      No-Fly Zone        · Thor's Hammer    — under your basket: a 180° two-handed block slammed into the floor
//   Chameleon  Mirror Match       · Perfect Rhythm   — borrow the SP2 of the strongest opponent on the court
//   Limitless  Logo Launch        · Catch & Shoot    — call for it; on the catch you're already rising, no windup
//   Wildcard   Formless           · Streetball Fake  — throw it off the board/floor back to yourself; the D bites
//   Emperor    Ankle Breaker      · Court Vision     — read a pass or a shot and take it out of the air, guaranteed
//   Ace        Meteor Jam         · Partial Zone     — 10 s of max sprint, leap and dunk power
//   Titan      Brick Wall & Roll  · Vice Claw        — one-handed snatches from twice the normal reach
//   Lockdown   Full-Court Press   · Spider Web       — an aura: their dribble slows, your steals reach further, come back faster and go through anything
//   Hustle     Tip-Out Frenzy     · Diving Save      — launch at a loose ball and whip it to a teammate before you hit the floor
//   Mirage     Mirage Shot        · Perfect Fake     — (Himuro) a shot released twice; a fake so real everyone bites
'use strict';
(function (GK) {
  const C = GK.COURT, M = () => GK.match, K = GK.sp, SP = GK.SP;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  const zone = (p) => p.zoneT > 0;
  Object.assign(SP, {
    mirage: { name: 'Mirage Shot', jp: '陽炎のシュート', cd: 45, dur: 0, col: '#c8d8ff', ball: 'have', desc: 'A shot released twice: the defender jumps at the first release, the real one comes after he\'s already falling. Can\'t be blocked, barely contested.' },
    misdirect: { name: 'Misdirection', jp: 'ミスディレクション', cd: 30, dur: 4, col: '#9ad8ff', ball: 'any', slot: 2, desc: 'For 4 seconds the other team can\'t see you (your teammates see you faintly): nobody guards you and passes to you can\'t be read. When you reappear, anyone right next to you freezes.' },
    thor: { name: 'Thor\'s Hammer', jp: 'トールハンマー', cd: 60, dur: 5, col: '#c07aff', ball: 'def', slot: 2, desc: 'Under your own basket: the next shot or move near you meets a massive 180° two-handed block that slams the ball straight into the court — and the closest opponents go down.' },
    rhythm: { name: 'Perfect Rhythm', jp: '完全無欠の模倣', cd: 60, dur: 15, col: '#ffe27a', ball: 'any', slot: 2, desc: 'Copy the SP2 of the strongest opponent on the court: your SP2 button becomes his move for one use (15 s).' },
    catchshoot: { name: 'Catch & Shoot', jp: 'キャッチ&シュート', cd: 60, dur: 10, col: '#5aff9a', ball: 'noball', slot: 2, desc: 'A marker over your head tells the ball handler to pass you the ball. When he does, you rise as it flies and shoot it the instant it touches your hands — no windup.' },
    streetfake: { name: 'Streetball Fake', jp: 'ストリートフェイク', cd: 30, dur: 0, col: '#5a8aff', ball: 'have', slot: 2, desc: 'Mid-shot or mid-drive: throw the ball off the backboard (or the floor) back to yourself. The defence bites — your follow-up is wide open.' },
    vision: { name: 'Court Vision', jp: '天帝の眼', cd: 60, dur: 6, col: '#ff4a4a', ball: 'def', slot: 2, desc: 'For 6 seconds: if a pass or a shot from the ball handler passes near you, you flash onto its path and take it — guaranteed, it can\'t be countered.' },
    partial: { name: 'Partial Zone', jp: '部分ゾーン', cd: 120, dur: 10, col: '#ffa03a', ball: 'any', slot: 2, desc: 'For 10 seconds your sprint speed, vertical leap and dunk power go to the max, with a faint trail behind you.' },
    vice: { name: 'Vice Claw', jp: 'バイスクロー', cd: 60, dur: 10, col: '#d8a870', ball: 'any', slot: 2, desc: 'For 10 seconds you snatch rebounds and loose balls one-handed out of the air from twice the normal reach, shrugging off box-outs.' },
    spider: { name: 'Spider Web', jp: '蜘蛛の巣', cd: 60, dur: 8, col: '#ff5aa0', ball: 'def', slot: 2, desc: 'An aura around you: opponents dribble slower inside it, your steal reach widens, your steal cooldown drops, and your steals go through untouchable crossovers.' },
    dive: { name: 'Diving Save', jp: 'ダイビングセーブ', cd: 40, dur: 0, col: '#aaff5a', ball: 'loose', slot: 2, desc: 'When the ball is loose (or about to go out): launch yourself across the floor, save it and whip it to the nearest teammate before you hit the ground.' },
    perfectFake: { name: 'Perfect Fake', jp: '完璧なフェイク', cd: 30, dur: 0, col: '#a8b8e8', ball: 'have', slot: 2, desc: 'A fake so perfect that everyone near you bites: the close ones jump, the others freeze. You keep the ball, wide open.' },
  });
  GK.SP_BAGS = {
    direct: { name: 'Phantom', sp2: 'misdirect' }, nofly: { name: 'Aegis', sp2: 'thor' }, mirror: { name: 'Chameleon', sp2: 'rhythm' },
    logo: { name: 'Limitless', sp2: 'catchshoot' }, formless: { name: 'Wildcard', sp2: 'streetfake' }, ankle: { name: 'Emperor', sp2: 'vision' },
    meteor: { name: 'Ace', sp2: 'partial' }, wall: { name: 'Titan', sp2: 'vice' }, press: { name: 'Lockdown', sp2: 'spider' },
    tipout: { name: 'Hustle', sp2: 'dive' }, mirage: { name: 'Mirage', sp2: 'perfectFake' },
  };
  GK.SP_KEYS = Object.keys(GK.SP_BAGS);
  GK.SP_OF_PS.slasher = GK.SP_OF_PS.slasher || 'mirage';
  GK.spBagText = (k) => { const b = GK.SP_BAGS[k]; return b ? `${b.name}: ${SP[k].name} + ${SP[b.sp2].name}` : ''; };

  // ---------------------------------------------------------------- who has what
  const has0 = K.has;
  K.has = (p, k) => has0(p, k) || p.sp2On === k;
  const has = K.has;
  K.of2 = (p) => { if (p.sp2Alt && !p.sp2AltUsed && p.sp2AltT > 0) return p.sp2Alt; const b = GK.SP_BAGS[K.of(p)] || GK.SP_BAGS[p.d.sp]; return b ? b.sp2 : null; };
  const looseBall = (m) => { const b = m.ball, f = b.flight; return !b.holder && b.state !== 'dead' && (!f || f.kind === 'loose' || (f.kind === 'shot' && f.done) || (f.kind === 'pass' && f.short && f.t > f.T * 0.7)); };
  const opps = (m, p) => m.players.filter((o) => o.team !== p.team && !o.benched && o.state !== 'down');
  const power = (o) => (o.radar ? Object.values(o.radar).reduce((a, v) => a + v, 0) : 0) + (o.zoneT > 0 ? 40 : 0);
  const strongestWithSp2 = (m, p) => opps(m, p).filter((o) => { const b = GK.SP_BAGS[o.d.sp]; return b && b.sp2 !== 'rhythm'; }).sort((a, b) => power(b) - power(a))[0] || null;
  K.why2 = function (p, k) {
    const m = M(); if (!m || !k || !SP[k]) return 'No SP2';
    if (m.phase !== 'live') return 'Wait for live play';
    if (p.benched || p.state === 'down' || p.frzT > 0) return 'You can\'t right now';
    const alt = p.sp2Alt === k && !p.sp2AltUsed && p.sp2AltT > 0;
    if ((p.sp2Cd || 0) > 0 && !alt) return `${SP[k].name}: ${Math.ceil(p.sp2Cd)} s`;
    if (p.sp2On && p.sp2T > 0) return `${SP[p.sp2On].name} is on`;
    const s = SP[k], onO = p.onOffense, theirBall = m.ball.holder && m.ball.holder.team !== p.team;
    if (s.ball === 'have' && !p.hasBall) return 'You need the ball';
    if (s.ball === 'def' && (onO || (m.ball.holder && m.ball.holder.team === p.team))) return 'Only on defense';
    if (s.ball === 'noball' && (p.hasBall || !onO)) return 'Get open first (offense, without the ball)';
    if (s.ball === 'loose' && !(looseBall(m) && GK.dist(p, m.ball) < 9)) return 'Only when the ball is loose nearby';
    if (k === 'thor' && C.distHoop(p.x, p.y, p.defendSide) > 4.8) return 'Get under your basket';
    if (k === 'rhythm' && !strongestWithSp2(m, p)) return 'Nobody to copy';
    if (k === 'streetfake' && !(p.dribbling || p.rushT > 0 || p.dashT > 0 || p.state === 'gather')) return 'Mid-drive or mid-shot';
    void theirBall; return null;
  };
  // ---------------------------------------------------------------- use SP2
  K.use2 = function (p, quiet) {
    const k = K.of2(p), why = K.why2(p, k);
    if (why) { if (p.user && !quiet) GK.emit('toast', why, 1.4); return false; }
    const m = M(), alt = p.sp2Alt === k && !p.sp2AltUsed && p.sp2AltT > 0;
    if (alt) { p.sp2AltUsed = true; p.sp2Alt = null; } else p.sp2Cd = K.cdFor(p, k);
    p.spTrailT = Math.max(p.spTrailT || 0, 2.2);
    K.cut(p, k);
    const dur = K.durFor(p, k);
    switch (k) {
      case 'misdirect': case 'thor': case 'catchshoot': case 'vision': case 'vice': case 'spider': p.sp2On = k; p.sp2T = dur; break;
      case 'rhythm': rhythm(p, m); break;
      case 'partial': partialOn(p, dur); break;
      case 'streetfake': streetFake(p, m); break;
      case 'dive': diveOn(p, m); break;
      case 'perfectFake': perfectFake(p, m); break;
    }
    if (k === 'catchshoot' && m.ball.holder && m.ball.holder.user && m.ball.holder.team === p.team) GK.emit('toast', `⬇ ${nm(p)} is calling for it — pass!`, 1.8);
    m.ref.log(`${nm(p)} — SP2: ${SP[k].name}${zone(p) ? ' (Zone)' : ''}`); GK.memo('SP', p);
    return true;
  };
  // SP1 extras (bags whose SP1 is new)
  K.use1Extra = function (p, k) { if (k === 'mirage') mirageShot(p, M()); };

  // ---------------------------------------------------------------- the moves
  function rhythm(p, m) {
    const t = strongestWithSp2(m, p); if (!t) return;
    p.sp2Alt = GK.SP_BAGS[t.d.sp].sp2; p.sp2AltUsed = false; p.sp2AltT = K.durFor(p, 'rhythm');
    p.say(GK.pick(['…your rhythm. It\'s mine now.', 'Perfect copy.', 'I\'ll borrow that.']), 1.8);
    if (p.user) GK.emit('toast', `SP2 → ${SP[p.sp2Alt].name} (from ${nm(t)}) — one use`, 2.2);
  }
  function partialOn(p, dur) {
    if (!p._partial) p._partial = { speed: p.r.speed, accel: p.r.accel, jump: p.r.jump, dunk: p.r.dunk };
    Object.assign(p.r, { speed: 99, accel: 99, jump: 99, dunk: 99 }); p.radar = GK.radarOf(p.r);
    p.sp2On = 'partial'; p.sp2T = dur; p.spTrailT = dur; p.trailWeak = true;
    p.say(GK.pick(['…', 'Hah.', 'Let\'s go.']), 1);
  }
  function partialOff(p) { if (p._partial) { Object.assign(p.r, p._partial); p._partial = null; p.radar = GK.radarOf(p.r); } p.trailWeak = false; }
  function streetFake(p, m) {
    const b = m.ball, side = p.attackSide, dh = C.distHoop(p.x, p.y, side), off = dh < 5.5;
    // the D bites on it
    for (const o of opps(m, p)) { const d = GK.dist(o, p); if (d < 1.7 && o.z < 0.05) o.jump(Math.atan2(p.y - o.y, p.x - o.x)); else if (d < 3.2) o.frzT = Math.max(o.frzT || 0, 1.2); }
    // the ball: off the glass (near the rim) or off the floor, and straight back into his hands
    const T = off ? 0.9 : 0.62, tx = p.x + GK.clamp(p.vx, -3, 3) * T * 0.8, ty = p.y + GK.clamp(p.vy, -3, 3) * T * 0.8, z0 = 1.2, z1 = 1.15;
    p.dribbling = false; p.pickedUp = false; p.state = 'free'; p.stateT = 0; p.held = false; p.feintT = 0;
    b.holder = null; b.state = 'air'; b.x = p.x; b.y = p.y; b.z = z0;
    const vz = (z1 - z0 + 0.5 * 9.81 * T * T) / T * (off ? 1.15 : 0.8);
    b.flight = { kind: 'pass', from: p, to: p, lob: true, t: 0, T, x0: p.x, y0: p.y, z0, vx: (tx - p.x) / T, vy: (ty - p.y) / T, vz, rolled: new Set(), speed: 8, power: 0.7, short: false, dist: Math.hypot(tx - p.x, ty - p.y), untouchable: true, selfFake: true, fumbleRolled: true };
    b.lastTouch = p; p.invulnT = Math.max(p.invulnT || 0, 1);
    GK.emit('sfx', off ? 'rim' : 'bounce'); GK.emit('banner', { text: 'STREETBALL FAKE', sub: nm(p), kind: 'ref' }); GK.emit('crowd', 'ooh');
  }
  function diveOn(p, m) {
    p.diveT = 0.6; p.diving = true; p.state = 'free';
    p.say(GK.pick(['MINE!', 'Not out!', 'GOT IT—']), 1);
  }
  function perfectFake(p, m) {
    let n = 0;
    for (const o of opps(m, p)) { const d = GK.dist(o, p); if (d < 1.9 && o.z < 0.05 && o.jump(Math.atan2(p.y - o.y, p.x - o.x))) n++; else if (d < 3.3) { o.frzT = Math.max(o.frzT || 0, 1.4); n++; } }
    p.invulnT = Math.max(p.invulnT || 0, 1.2); p.boostT = Math.max(p.boostT || 0, 1.2); p.feintT = 0.4;
    GK.emit('banner', { text: 'PERFECT FAKE', sub: n ? `${n} defender${n > 1 ? 's' : ''} bit on it` : nm(p), kind: 'ref' }); if (n) GK.emit('crowd', 'ooh');
  }
  function mirageShot(p, m) {
    if (!p.hasBall) return;
    const d = opps(m, p).sort((a, b) => GK.dist(a, p) - GK.dist(b, p))[0];
    if (d && GK.dist(d, p) < 2.8 && d.z < 0.05) d.jump(Math.atan2(p.y - d.y, p.x - d.x)); // he jumps at the first release
    p.rushT = 0; p.dashT = 0;
    if (p.state !== 'gather') p.gather();
    p.steps = 0; p._spShot = 'mirage';
    p.shoot(p.user ? 0.95 : 0.9);
  }
  // Thor's Hammer: the ball straight down into the floorboards
  function slam(p, m, f, h) {
    const b = m.ball;
    p.sp2On = null; p.sp2T = 0;
    if (p.z < 0.05) p.startJump(p.jumpH() * 1.35);
    if (f) m.ref.block(b, f, p);
    else if (h) { h.knockDown(1.2); if (b.holder === h) b.drop && b.drop(h); p.st.blk++; GK.zoneEvent && GK.zoneEvent(p, 'block'); }
    if (!b.holder) { b.flight = { kind: 'loose' }; b.state = 'loose'; const a = Math.atan2(C.hoopY - p.y, C.hoopX[p.attackSide] - p.x); b.vx = Math.cos(a) * 1.6; b.vy = Math.sin(a) * 1.6; b.vz = -7; b.lastTouch = p; }
    for (const o of opps(m, p)) if (GK.dist(o, p) < 2.6) o.knockDown(1.1);
    GK.emit('banner', { text: 'THOR\'S HAMMER', sub: nm(p), kind: 'big' }); GK.emit('shake', 14); GK.emit('crowd', 'ooh'); GK.emit('sfx', 'block');
    GK.emit('fx', { kind: 'dust', x: p.x, y: p.y, n: 18, spd: 3 });
    m.ref.log(`${nm(p)} slams it into the floor — Thor's Hammer`);
  }
  // nearest point on the ball's remaining path
  function pathPoint(f, b) {
    const ex = f.x0 + f.vx * f.T, ey = f.y0 + f.vy * f.T;
    return (p) => { const dx = ex - b.x, dy = ey - b.y, L2 = dx * dx + dy * dy || 1; const t = GK.clamp(((p.x - b.x) * dx + (p.y - b.y) * dy) / L2, 0, 1); return { x: b.x + dx * t, y: b.y + dy * t }; };
  }

  // ---------------------------------------------------------------- per frame
  const tick0 = K.tick;
  K.tick = function (p, dt) {
    tick0(p, dt);
    const m = M(); if (!m) return;
    if (p.sp2Cd > 0) p.sp2Cd = Math.max(0, p.sp2Cd - dt);
    if (p.sp2AltT > 0) { p.sp2AltT -= dt; if (p.sp2AltT <= 0) p.sp2Alt = null; }
    if (p.sp2T > 0) {
      p.sp2T -= dt;
      if (p.sp2T <= 0) {
        const k = p.sp2On; p.sp2On = null;
        if (k === 'partial') partialOff(p);
        if (k === 'misdirect') { // he's back — and whoever was right there freezes
          const near = opps(m, p).filter((o) => GK.dist(o, p) < 1.9);
          near.forEach((o) => { o.frzT = Math.max(o.frzT || 0, 1.4); });
          GK.emit('fx', { kind: 'spark', x: p.x, y: p.y, z: 1, n: 10, spd: 2 });
          if (near.length) GK.emit('banner', { text: 'MISDIRECTION', sub: `${near.map(nm).join(', ')} froze`, kind: 'ref' });
        }
        if (k === 'spider') p.webR = 0;
      }
    }
    if (p.sp2On === 'partial' && !p._partial) partialOn(p, p.sp2T);
    if (m.phase !== 'live') { p.diving = false; return; }
    const b = m.ball, f = b.flight;
    // Thor's Hammer: armed under your own basket
    if (has(p, 'thor') && C.distHoop(p.x, p.y, p.defendSide) < 4.8) {
      if (f && f.kind === 'shot' && !f.done && !f.blocked && f.shooter.team !== p.team && f.t < 0.6 && Math.hypot(b.x - p.x, b.y - p.y) < 3.2) slam(p, m, f, null);
      else { const h = b.holder; if (h && h.team !== p.team && GK.dist(h, p) < 2.4 && C.distHoop(h.x, h.y, h.attackSide) < 3.8 && (h.state === 'gather' || h.state === 'shoot' || h.state === 'layup' || h.dribbling)) slam(p, m, null, h); }
    }
    // Court Vision: a pass or a shot near you is yours
    if (has(p, 'vision') && f && !f.done && !b.holder) {
      const R = zone(p) ? 6 : 4.5;
      if ((f.kind === 'pass' && f.from.team !== p.team && !f.selfFake) || (f.kind === 'shot' && f.shooter.team !== p.team && f.t < 0.35)) {
        const pt = pathPoint(f, b)(p);
        if (Math.hypot(pt.x - p.x, pt.y - p.y) < R) {
          for (let i = 0; i < 5; i++) GK.emit('fx', { kind: 'spark', x: GK.lerp(p.x, pt.x, i / 4), y: GK.lerp(p.y, pt.y, i / 4), z: 1, n: 2, spd: 1 });
          p.x = pt.x; p.y = pt.y; p.vx = p.vy = 0; p.sp2On = null; p.sp2T = 0;
          if (f.kind === 'pass') m.ref.intercept(p, f);
          else { m.ref.block(b, f, p); b.give(p, 'steal'); }
          GK.emit('banner', { text: 'COURT VISION', sub: `${nm(p)} saw it coming`, kind: 'big' });
        }
      }
    }
    // Vice Claw: one hand, twice the reach
    if (has(p, 'vice') && looseBall(m) && p.state !== 'down' && Math.hypot(b.x - p.x, b.y - p.y) < 1.6 && b.z < p.reach + 0.9 && b.z > 0.05) {
      b.give(p, m.lastShot ? 'rebound' : 'loose'); GK.emit('sfx', 'catch');
      GK.emit('fx', { kind: 'star', x: b.x, y: b.y, z: b.z, n: 5, spd: 2 }); if (!p._viceSaid) { p._viceSaid = true; GK.emit('banner', { text: 'VICE CLAW', sub: nm(p), kind: 'ref' }); }
    }
    if (!has(p, 'vice')) p._viceSaid = false;
    // Spider Web: slow their dribble inside it
    if (has(p, 'spider')) { p.webR = zone(p) ? 4.4 : 3.6; for (const o of opps(m, p)) if (o.hasBall && GK.dist(o, p) < p.webR) o.webT = 0.2; }
    if (p.webT > 0) p.webT -= dt;
    // Catch & Shoot: the AI ball handler hits him; on the catch he goes straight up with it
    if (has(p, 'catchshoot')) {
      const h = b.holder;
      if (h && h !== p && h.team === p.team && !h.user && (h.state === 'free' || h.state === 'gather') && m.time - (p._csAsk || 0) > 0.7) { p._csAsk = m.time; if (Math.random() < 0.55) h.passTo(p, false, 0.85); }
      if (p.hasBall && (p.state === 'free' || p.state === 'gather')) { p.sp2On = null; p.sp2T = 0; p.rushT = 0; if (p.state !== 'gather') p.gather(); p.steps = 0; p._spShot = 'catchshoot'; p.shoot(p.user ? 0.95 : 0.9); GK.emit('banner', { text: 'CATCH & SHOOT', sub: nm(p), kind: 'zone' }); }
    }
    // Diving Save: a flat-out launch at the ball
    if (p.diving) {
      p.diveT -= dt;
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, v = 13;
      if (!b.holder) { p.x += dx / d * Math.min(d, v * dt); p.y += dy / d * Math.min(d, v * dt); p.face = Math.atan2(dy, dx); }
      if (!b.holder && d < 0.95 && b.z < 2.4) {
        p.diving = false; b.give(p, 'loose');
        const mate = m.players.filter((o) => o.team === p.team && o !== p && !o.benched && o.state !== 'down').sort((a, c) => GK.dist(a, p) - GK.dist(c, p))[0];
        if (mate) { p._spPass = true; p.passTo(mate, false, 0.85); }
        p._diveFall = 0.35; GK.emit('banner', { text: 'DIVING SAVE', sub: nm(p), kind: 'ref' }); GK.emit('crowd', 'cheer');
      } else if (p.diveT <= 0 || b.holder) { p.diving = false; p._diveFall = 0.01; }
    }
    if (p._diveFall > 0) { p._diveFall -= dt; if (p._diveFall <= 0 && (!p.hasBall || p.state !== 'pass')) p.knockDown(0.8); else if (p._diveFall <= 0) p._diveFall = 0.05; }
    // the NPCs pick their moment
    if (!p.user || m.autoplay) { p.sp2AiT = (p.sp2AiT || 0) - dt; if (p.sp2AiT <= 0) { p.sp2AiT = 0.5; ai2(p, m); } }
  };
  function ai2(p, m) {
    const k = K.of2(p); if (!k || K.why2(p, k)) return;
    const b = m.ball, h = b.holder, f = b.flight, side = p.attackSide, d = p.hasBall ? C.distHoop(p.x, p.y, side) : 99;
    const def = opps(m, p).sort((a, c) => GK.dist(a, p) - GK.dist(c, p))[0], dDef = def ? GK.dist(def, p) : 9;
    const close = m.clock < 30 && Math.abs(m.teams[0].score - m.teams[1].score) <= 6;
    const eager = 0.3 + (p.zoneT > 0 ? 0.3 : 0) + (close ? 0.2 : 0);
    let go = false;
    switch (k) {
      case 'misdirect': go = p.onOffense && !p.hasBall && h && h.team === p.team && dDef < 2; break;
      case 'thor': go = h && h.team !== p.team && C.distHoop(h.x, h.y, h.attackSide) < 4 && GK.dist(p, h) < 3.5; break;
      case 'rhythm': go = !!strongestWithSp2(m, p) && power(strongestWithSp2(m, p)) > power(p); break;
      case 'catchshoot': go = p.onOffense && !p.hasBall && h && h.team === p.team && GK.ai.openness(p) > 1.4 && C.distHoop(p.x, p.y, side) < 8; break;
      case 'streetfake': go = p.hasBall && dDef < 1.2 && d < 7 && (p.dribbling || p.rushT > 0); break;
      case 'vision': go = h && h.team !== p.team && GK.dist(p, h) < 6 && (h.state === 'gather' || h.state === 'pass'); break;
      case 'partial': go = (p.hasBall && d < 10) || (close && p.onOffense); break;
      case 'vice': go = f && f.kind === 'shot' && !f.done && C.distHoop(p.x, p.y, f.side) < 4.2; break;
      case 'spider': go = h && h.team !== p.team && GK.dist(p, h) < 3; break;
      case 'dive': go = looseBall(m) && GK.dist(p, b) < 8 && GK.dist(p, b) > 1.5 && !m.players.some((o) => o !== p && !o.benched && GK.dist(o, b) < GK.dist(p, b) * 0.6); break;
      case 'perfectFake': go = p.hasBall && dDef < 1.5 && (p.dribbling || p.state === 'gather') && d < 8; break;
    }
    if (go && Math.random() < eager) K.use2(p, true);
  }

  // ---------------------------------------------------------------- what you see
  K.drawOver = function (ctx, m, proj, P) {
    for (const p of m.players) {
      if (p.benched) continue;
      if (has(p, 'spider') && p.webR) { // the web on the floor
        const s = proj(p.x, p.y, 0), r = p.webR * P;
        ctx.save(); ctx.globalAlpha = 0.22 + Math.sin(m.time * 4) * 0.05; ctx.strokeStyle = SP.spider.col; ctx.lineWidth = 1;
        for (const k of [0.35, 0.7, 1]) { ctx.beginPath(); ctx.ellipse(s.x, s.y, r * k, r * k * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); }
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.5); ctx.stroke(); }
        ctx.restore();
      }
      if (has(p, 'catchshoot')) { // "pass it to me": a bouncing marker over his head
        const s = proj(p.x, p.y, 2.25 + Math.abs(Math.sin(m.time * 5)) * 0.25);
        ctx.save(); ctx.fillStyle = SP.catchshoot.col; ctx.strokeStyle = '#0a2a14'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(s.x - 5, s.y - 6); ctx.lineTo(s.x + 5, s.y - 6); ctx.lineTo(s.x, s.y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (has(p, 'thor') && C.distHoop(p.x, p.y, p.defendSide) < 4.8) { const s = proj(p.x, p.y, 0); ctx.save(); ctx.globalAlpha = 0.3; ctx.strokeStyle = SP.thor.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, 2.6 * P, 1.3 * P, 0, Math.PI, 0); ctx.stroke(); ctx.restore(); }
      if (has(p, 'vision')) { const s = proj(p.x, p.y, 2.1); ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = SP.vision.col; ctx.beginPath(); ctx.ellipse(s.x, s.y - 2, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(s.x, s.y - 2, 1.2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
  };
})(window.GK);
