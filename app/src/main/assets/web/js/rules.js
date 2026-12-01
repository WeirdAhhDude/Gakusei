// Gakusei — the referee: clocks, possession, shots (odds, blocks, goaltending, rim bounces), catches &
// rebounds, fouls (block/charge/reach/moving screen/shooting), free throws, violations, inbounds, tip-off.
// Rules follow FIBA (24 s shot clock, 14 s reset on offensive rebounds, 8 s, 3 s, 5 s, bonus at 5 team fouls).
'use strict';
(function (GK) {
  const C = GK.COURT, G = 9.81;
  const M = () => GK.match;
  const nm = (p) => (p.user ? 'You' : p.name.replace(/ #\d+$/, ''));
  // "You scores" → "You score": second person for the user's own lines
  const vb = (p, s3) => (p.user ? s3.replace(/^(\w+?)(es|s)\b/, (w, a, e) => (/(ss|sh|ch|x)$/.test(a) ? a : e === 'es' ? a + 'e' : a)) : s3);

  class Ref {
    constructor(m) { this.m = m; }
    // ---------------------------------------------------------------- helpers
    whistle(text, sub) { GK.emit('sfx', 'whistle'); GK.emit('banner', { text, sub, kind: 'ref' }); }
    log(text) { const m = this.m; m.log.push({ t: m.clock, period: m.period, text, score: m.teams.map((t) => t.score).join('-') }); GK.emit('log', text); }
    opp(team) { return this.m.teams[1 - team.i]; }
    // ---------------------------------------------------------------- possession
    onPossession(p, how) {
      const m = this.m, f = m.lastShot; m.lastHow = how;
      if (how === 'rebound' && f) {
        const off = p.team === f.shooter.team;
        if (off) p.st.oreb++; else p.st.dreb++;
        p.addAdren(off ? 8 : 5);
        if (Math.random() < 0.35) GK.emit('crowd', off ? 'ooh' : 'cheer');
        this.log(`${nm(p)} ${off ? 'offensive' : 'defensive'} rebound`.replace(/^You (\w)/, 'You — $1'));
        m.lastShot = null;
        if (off && f.touchedRim) { m.shotClock = C.half ? m.shotFull : Math.max(m.shotClock, 14); m.scOff = false; }
      }
      // a poked ball: the steal counts only if the defense comes up with it
      const pk = m.ball.poke; m.ball.poke = null;
      if (pk && p.team === pk.by.team && pk.from.team !== p.team) {
        pk.by.st.stl++; (pk.from.st.tov++, GK.zoneEvent(pk.from, 'tov')); pk.by.addAdren(12); GK.zoneEvent(pk.by, 'steal'); GK.memo('STL', pk.by, pk.from);
        if (pk.from.user) m.events.push({ kind: 'turnover', t: m.clock });
        this.log(`${nm(pk.by)} ${vb(pk.by, 'steals')} it from ${nm(pk.from)}`);
        GK.emit('banner', { text: 'STEAL!', sub: nm(pk.by), kind: 'big' }); GK.emit('crowd', 'cheer');
      }
      if (m.poss !== p.team.i) this.newPossession(p.team);
      // a shot or a loose ball ends team control: control starts again wherever you grab it (no false backcourt calls)
      if (how === 'rebound' || how === 'loose' || how === 'tip') { m.inFront = C.frontcourt(p.x, p.attackSide); if (!m.inFront) m.backT = 0; }
      if (m.phase === 'inbound' && how !== 'inbound-hold' && p !== m.inbounder) { m.phase = 'live'; m.inbounder = null; } // touched in-bounds: play on, clocks run
      if (m.phase === 'tip') m.phase = 'live';
      if (m.lastPass && m.lastPass.to === p && m.clockRunning !== false) { m.assistFrom = { from: m.lastPass.from, to: p, t: m.time }; }
      else if (m.assistFrom && m.assistFrom.to !== p) m.assistFrom = null;
    }
    newPossession(team) {
      const m = this.m;
      m.possId = (m.possId || 0) + 1;
      m.poss = team.i; m.shotClock = m.shotFull || 24; m.scOff = false; m.backT = 0; m.possT = 0; m.lastPass = null; m.assistFrom = null;
      m.inFront = !!C.half; m.cleared = !C.half; // half court: a new possession has to be taken behind the arc first
      m.players.forEach((p) => (p.keyT = 0));
      GK.emit('possession', team);
    }
    onPass(from, to) {
      const m = this.m;
      m.lastPass = { from, to, t: m.time };
      if (m.phase === 'inbound') { m.inboundPassed = true; m.phase = 'live'; m.inbounder = null; } // the ball is in: play on
    }
    // ---------------------------------------------------------------- shots
    // the shooter's contest cone: 90° toward the rim, 2.4 m deep. Every defender standing in it takes
    // something off the shot — how much depends on how close he is, his defence, his block, his size,
    // and whether he's up in the air with a hand in the face.
    contestOf(p) {
      if (GK.sp && (GK.sp.has(p, 'misdirect') || p._spShot === 'mirage')) return { dist: 9, jumping: false, who: null, pen: 0 }; // nobody can see him / he's already shot it twice
      const m = this.m, side = p.attackSide; let best = 9, jumping = false, who = null, pen = 0;
      const toHoop = Math.atan2(C.hoopY - p.y, C.hoopX[side] - p.x);
      for (const d of m.players) {
        if (d.team === p.team || d.state === 'down' || d.benched) continue;
        const dist = Math.hypot(d.x - p.x, d.y - p.y), toD = Math.atan2(d.y - p.y, d.x - p.x);
        const ang = Math.abs(GK.angDiff(toHoop, toD));
        const eff = dist * (Math.cos(ang) > -0.2 ? 1 : 1.8) - (d.in.stance ? 0.2 : 0) - (d.height - p.height) * 0.5;
        if (eff < best) { best = eff; jumping = d.z > 0.15 || d.state === 'jump'; who = d; }
        if (dist < 2.4 && ang < Math.PI / 4 + 0.08) {
          let c = (0.085 + (d.rating('perD') - 50) / 320 + (d.rating('block') - 50) / 520 + (d.height - p.height) * 0.25) * (1 - dist / 2.4);
          if (d.z > 0.15 || d.state === 'jump') c *= 1.6;
          if (d.in.stance) c *= 1.15;
          if (d.staggerT > 0) c *= 0.3;
          c *= 1 + 0.3 * d.zoneK;
          if (GK.isPS(d, 'anchor') && C.inKey(p.x, p.y, side)) c *= 1.6;      // nothing gets past him in the paint
          if (GK.isPS(d, 'stay')) c *= 1.15;
          pen += Math.max(0.015, c);
        }
      }
      // a great shooter shrugs off a hand in the face; a fadeaway creates space; the unpredictable scorer loves it contested
      pen /= 0.7 + 0.3 * GK.sk(p.rating(C.isThree(p.x, p.y, side) ? 'three' : 'mid'));
      if (p.fade) pen *= 0.6;
      if (GK.isPS(p, 'wild')) pen *= 0.55;
      return { dist: best, jumping, who, pen: Math.min(0.32, pen) };
    }
    shotOutcome(p, kind, d) {
      const m = this.m, side = p.attackSide, r = (k) => p.rating(k);
      const value = kind === 'ft' ? 1 : C.isThree(p.x, p.y, side) && kind === 'jumper' ? 3 : 2;
      // shooting follows the stat curve: each point near the top is worth more (a maxed shooter barely misses open looks)
      const g = (k) => GK.sk(r(k)) - 1;
      const deep = GK.isPS(p, 'deep'), dd = deep ? Math.min(d, 6.9 + Math.max(0, d - 10) ) : d; // the deep shooter: no range penalty out to 10 m
      let prob;
      if (kind === 'ft') prob = 0.66 + g('ft') * 0.17;
      else if (kind === 'dunk') prob = 0.84 + g('dunk') * 0.08;
      else if (kind === 'layup') prob = 0.62 + g('finish') * 0.17;
      else if (d < 3) prob = 0.54 + g('mid') * 0.19;
      else if (value === 2) prob = 0.48 - (d - 3) * 0.012 + g('mid') * 0.21;
      else if (dd < 8.2) prob = 0.37 - (dd - 6.75) * 0.03 + g('three') * 0.21;
      else prob = Math.max(0.02, 0.22 - (dd - 8.2) * 0.04 + g('three') * 0.14);
      let contest = { dist: 9, jumping: false, pen: 0 };
      if (kind !== 'ft') {
        contest = this.contestOf(p);
        prob -= contest.pen * (kind === 'dunk' ? 0.6 : 1);
        if (contest.pen < 0.01 && contest.dist > 2.6) prob += 0.04; // wide open
        if (kind === 'jumper' && (p.gatherRun || p.steps > 0) && d > 3 && !GK.isPS(p, 'wild')) prob -= 0.05; // off-balance on the move
        if (p.fade) prob += GK.isPS(p, 'wild') ? 0.06 : -0.04; // a fadeaway: harder to hit, harder to block (his specialty)
        if (GK.codes && GK.codes.tilted(p)) prob -= 0.06; // rattled (trash talk, a scuffle)
        if (GK.isPS(p, 'catchShoot') || GK.isPS(p, 'corner')) { if (p.st && m.lastPass && m.lastPass.to === p && m.time - m.lastPass.t < 1.6 && contest.pen < 0.08) prob += 0.07; } // rhythm on the catch
      }
      if (p.stamina < 30) prob -= 0.05; if (p.stamina < 10) prob -= 0.08;
      if (p.cramp) prob -= 0.1;
      if (p.zoneT > 0) prob += (kind === 'ft' ? 0.1 : 0.16) * p.zoneK;
      prob += (p.adren - 50) / 1500;
      // release timing (the white ring): the user gets a quality from the meter; NPCs roll their own
      let q = p.shotQ;
      if (q == null) q = GK.clamp(0.6 + (p.brain.composure - 0.5) * 0.3 + GK.rand(-0.3, 0.3) + (Math.min(100, p.rating('iq')) - 60) / 500, 0, 1);
      // the release: green = a big boost (bigger for you — you had to time it), early/late hurts
      const green = q >= 0.9, big = p.user ? 0.22 : 0.16;
      if (kind === 'jumper') prob += green ? big : q >= 0.65 ? 0.05 : q < 0.25 ? -0.14 : -0.03;
      else if (kind === 'ft') prob += green ? 0.14 : q >= 0.65 ? 0.04 : q < 0.25 ? -0.12 : 0;
      else prob += green ? big * 0.6 : q >= 0.65 ? 0.03 : q < 0.25 ? -0.1 : 0;
      // pressure: close game, last seconds
      const diff = Math.abs(m.teams[0].score - m.teams[1].score);
      if (m.clock < 12 && diff <= 3) prob += (p.brain.composure - 0.5) * 0.12;
      prob = GK.clamp(prob, 0.02, kind === 'dunk' ? 0.98 : kind === 'jumper' ? 0.86 + 0.1 * Math.min(1, GK.sk01(r(value === 3 ? 'three' : 'mid'))) : 0.95);
      // SP moves: Logo Launch ignores range & hands; Formless only cares about your shooting; Meteor Jam plows through
      const spShot = p._spShot || (p.spArm === 'logo' && kind === 'jumper' ? 'logo' : null), Z = p.zoneT > 0;
      if (spShot === 'logo') prob = (Z ? 0.72 : 0.42) + (Z ? 0.24 : 0.36) * Math.min(1, GK.sk01(r('three'))) + (q >= 0.9 ? 0.08 : q < 0.25 ? -0.12 : 0);
      else if (spShot === 'formless') prob = Math.max(prob + contest.pen * 0.8, (Z ? 0.55 : 0.34) + 0.4 * Math.min(1, GK.sk01(r(value === 3 ? 'three' : 'mid'))));
      else if (spShot === 'meteor') prob = Z ? 0.97 : 0.9;
      else if (spShot === 'mirage') prob = Math.max(prob, (Z ? 0.66 : 0.48) + 0.38 * Math.min(1, GK.sk01(r(value === 3 ? 'three' : 'mid'))));
      else if (spShot === 'catchshoot') prob = Math.max(prob, (Z ? 0.7 : 0.5) + 0.36 * Math.min(1, GK.sk01(r(value === 3 ? 'three' : 'mid'))));
      if (spShot) prob = GK.clamp(prob, 0.05, 0.98);
      const made = Math.random() < prob;
      const air = !made && kind === 'jumper' && (contest.dist < 0.6 || q < 0.12 || d > 9) && Math.random() < 0.35;
      if (GK.debug) GK.debug.push({ shot: kind, who: p.id, d: +d.toFixed(1), value, prob: +prob.toFixed(2), contest: +contest.dist.toFixed(1), pen: +contest.pen.toFixed(2), q: +q.toFixed(2), made, mode: m.teamSize, fade: !!p.fade });
      return { made: spShot ? Math.random() < prob : made, air: spShot ? false : air, value, prob, contest: contest.dist, quality: q, perfect: green, spShot };
    }
    onShot(p, f) {
      const m = this.m;
      m.lastShot = f; m.lastPass = null; m.scOff = false;
      if (f.spShot) { p._spShot = null; if (f.spShot === 'logo') p.spArm = null; if (f.spShot === 'logo') GK.emit('banner', { text: 'LOGO LAUNCH', sub: nm(p), kind: 'zone' }); }
      // No-Fly Zone: a shot inside the paint brings the defender flying
      if (f.shotKind !== 'ft' && C.inKey(p.x, p.y, p.attackSide)) { const d = m.players.find((o) => o.team !== p.team && !o.benched && o.state !== 'down' && GK.sp && GK.sp.has(o, 'nofly') && GK.dist(o, p) < 7); if (d) { f.noFly = d; const a = Math.atan2(p.y - d.y, p.x - d.x), dd = GK.dist(d, p); d.x += Math.cos(a) * Math.max(0, dd - 0.9) * 0.6; d.y += Math.sin(a) * Math.max(0, dd - 0.9) * 0.6; d.state = 'jump'; d.stateT = 0; d.startJump(d.jumpH() * 1.35); d.face = a; } }
      if (C.half && !m.cleared && f.shotKind !== 'ft') f.uncleared = true; // it won't count
      f.releasedAt = m.clock; f.clockLeft = m.clock;
      const assist = m.assistFrom && m.assistFrom.to === p && m.time - m.assistFrom.t < 5 ? m.assistFrom.from : null;
      f.assist = assist;
      // greedy shots: you shot a contested one while a teammate was wide open in a good spot
      if (p.user && f.contest < 1.3 && f.shotKind === 'jumper') {
        const open = GK.ai.openTeammates(p).filter((o) => o.openness > 2.6 && o.value > 0.8);
        if (open.length) { m.events.push({ kind: 'ignoredOpen', who: open[0].p, t: m.clock }); open[0].p.trustDelta = (open[0].p.trustDelta || 0) - 0.04; }
      }
      GK.emit('shot', { p, f });
      if (f.shotKind === 'dunk') GK.emit('banner', { text: 'DUNK!', kind: 'big' });
    }
    shotTick(ball, f, dt) {
      if (f.blocked || f.done) return;
      const m = this.m, desc = f.vz - G * f.t < 0;
      if (f.noFly && f.t > 0.08) { const d = f.noFly; f.noFly = null; const Z = d.zoneT > 0, pb = (f.spShot ? 0.35 : Z ? 0.9 : 0.72); f.rolled.add(d); if (Math.random() < pb) { this.block(ball, f, d); GK.emit('banner', { text: 'NO-FLY ZONE', sub: nm(d), kind: 'zone' }); return; } }
      for (const d of m.players) {
        if (d.team === f.shooter.team || f.rolled.has(d) || d.state === 'down') continue;
        const hd = Math.hypot(d.x - ball.x, d.y - ball.y), up = d.z > 0.12 || d.state === 'jump';
        if (hd > (up ? 1.05 : 0.6) * (1 + 0.2 * d.zoneK) || ball.z > d.reach + 0.45 || ball.z < 1.5) continue;
        f.rolled.add(d);
        const nearRim = C.distHoop(ball.x, ball.y, f.side) < 1.5;
        if (desc && nearRim) { // touched on the way down near the rim: goaltending, the basket counts
          if (d.z > 0.1 || d.reach > C.rimZ) { f.goaltend = d; this.whistle('GOALTENDING', `${nm(d)} — the basket counts`); this.log(`Goaltending on ${nm(d)}`); }
          continue;
        }
        if (desc) continue;
        const inAir = d.z > 0.12 || d.state === 'jump';
        const sh0 = f.shooter, behind = Math.cos(GK.angDiff(Math.atan2(C.hoopY - sh0.y, C.hoopX[f.side] - sh0.x), Math.atan2(d.y - sh0.y, d.x - sh0.x))) < -0.2;
        let p = (inAir ? 0.16 : 0.025) + (d.rating('block') - 50) / 220 + (f.shotKind === 'layup' ? 0.05 : 0) - (f.shotKind === 'dunk' ? 0.2 : 0) + (d.height - f.shooter.height) * 0.3;
        if (inAir && behind && f.shotKind !== 'jumper') p += 0.14;      // the chase-down block
        if (inAir && Math.abs(d.vz) < 1.6) p += 0.06;                   // timed at the top of the jump
        if (d.user && inAir) p += 0.06;
        p *= GK.clamp(1.3 - hd / 1.05, 0.3, 1) * (1 + 0.3 * d.zoneK);
        if (f.shooter.zoneT > 0) p -= 0.15;
        if (f.spShot === 'logo' || f.spShot === 'meteor') p *= 0.3; // the arc is too high / he's flying through you
        if (f.spShot === 'catchshoot') p *= 0.4; if (f.spShot === 'mirage') p = 0; // released after you're already falling
        if (GK.qte && GK.qte.blockCheck(m, f, d)) return;
        p += (GK.sk(d.rating('block')) - 1) * 0.1;
        if (Math.random() < GK.clamp(p, 0.02, 0.75)) { this.block(ball, f, d); return; }
      }
    }
    block(ball, f, d) {
      const m = this.m, s = f.shooter;
      f.blocked = true; f.done = true;
      s.st.fga++; if (f.value === 3) s.st.tpa++;
      d.st.blk++; d.addAdren(16); s.addAdren(-4); GK.zoneEvent(d, 'block'); GK.zoneEvent(s, 'miss'); GK.memo('BLK', d, s);
      // swatted: the ball gets THROWN away
      const away = Math.atan2(ball.y - d.y, ball.x - d.x) + GK.rand(-0.7, 0.7), sp = GK.rand(5.5, 8.5) + (d.r.strength - 60) * 0.03;
      ball.flight = { kind: 'loose' }; ball.state = 'loose';
      ball.vx = Math.cos(away) * sp; ball.vy = Math.sin(away) * sp; ball.vz = GK.rand(1.5, 3.5);
      ball.lastTouch = d; m.lastShot = null;
      GK.emit('banner', { text: 'BLOCKED!', sub: nm(d), kind: 'big' }); GK.emit('sfx', 'block'); GK.emit('crowd', 'ooh'); GK.emit('shake', 9);
      GK.emit('fx', { kind: 'star', x: ball.x, y: ball.y, z: ball.z, n: 8, spd: 3 });
      GK.cine('block', d); s.stagger(0.25);
      this.log(`${nm(d)} ${vb(d, 'blocks')} ${s.user ? 'your' : nm(s) + '\'s'} shot`);
      d.say(GK.pick(['Not today!', 'Get that outta here!', 'No!', '甘い!']), 1.4);
    }
    shotArrives(ball, f) {
      const m = this.m, s = f.shooter;
      f.done = true;
      if (f.shotKind === 'ft') return this.ftArrives(ball, f);
      if ((f.made || f.goaltend) && f.uncleared) { // half court: you didn't take it back behind the arc
        ball.flight = { kind: 'swish', t: 0, x: C.hoopX[f.side], y: C.hoopY }; ball.state = 'dead'; GK.emit('net', f.side);
        s.st.fga++; if (f.value === 3) s.st.tpa++;
        this.whistle('NO BASKET', 'Clear it behind the arc first'); this.log(`${nm(s)}'s basket doesn't count (not cleared)`);
        if (s.user) m.events.push({ kind: 'turnover', t: m.clock });
        this.dead(1.2, { type: 'check', team: this.opp(s.team) });
        return;
      }
      if (f.made || f.goaltend) {
        ball.flight = { kind: 'swish', t: 0, x: C.hoopX[f.side], y: C.hoopY }; ball.state = 'dead';
        GK.emit('net', f.side);
        GK.emit('sfx', f.shotKind === 'dunk' ? 'dunk' : 'swish');
        this.score(s, f.value, f);
      } else {
        // off the rim (or nothing at all)
        if (!f.air) { f.touchedRim = true; GK.emit('sfx', 'rim'); }
        s.st.fga++; if (f.value === 3) s.st.tpa++; GK.zoneEvent(s, 'miss');
        const away = Math.atan2(s.y - C.hoopY, s.x - C.hoopX[f.side]) + GK.rand(-1.1, 1.1);
        const sp = f.air ? 0 : GK.rand(0.8, f.value === 3 ? 2.7 : 2.1);
        ball.flight = { kind: 'loose' }; ball.state = 'loose';
        if (!f.air) { ball.vx = Math.cos(away) * sp; ball.vy = Math.sin(away) * sp; ball.vz = GK.rand(1.8, 3.4); }
        if (Math.random() < 0.3) GK.emit('crowd', 'ooh');
        GK.emit('miss', { s, f });
        this.log(`${nm(s)} ${vb(s, 'misses')} ${f.value === 3 ? 'a three' : f.shotKind === 'layup' ? 'a layup' : 'a jumper'}${f.air ? ' (airball)' : ''}`);
        if (f.air && s.team.i !== 0) GK.emit('crowd', 'cheer');
        // teammates react
        const mate = GK.pick(s.team.onCourt.filter((x) => x !== s && !x.user)); if (mate && Math.random() < 0.25) mate.say(GK.pick(GK.SHOUTS.dontmind), 1.2);
        if (m.foulPending) this.applyPendingFoul(false);
      }
    }
    score(s, value, f) {
      const m = this.m, team = s.team;
      team.score += value; team.run = (team.run || 0) + value; this.opp(team).run = 0;
      // the other bench stops the bleeding: a run against them, or a close finish (the AI coach — you call your own)
      const vic = this.opp(team), lead = team.score - vic.score;
      if (vic.i !== 0 && vic.timeouts > 0 && m.pendingTimeout == null && m.period === 1 &&
          ((team.run >= 6 && Math.random() < 0.7) || (m.clock < 25 && m.clock > 3 && lead >= 0 && lead <= 3 && vic.timeouts > 1 && Math.random() < 0.6))) this.requestTimeout(vic.i);
      s.st.pts += value; s.st.fgm++; s.st.fga++; if (value === 3) { s.st.tpm++; s.st.tpa++; }
      m.players.forEach((p) => (p.st.pm += p.team === team ? value : -value));
      const a = f && f.assist && f.assist !== s ? f.assist : null;
      if (a) { a.st.ast++; a.addAdren(12); if (a.user) s.trustDelta = (s.trustDelta || 0) + 0.05; GK.zoneEvent(a, 'assist'); }
      GK.zoneEvent(s, 'score', a);
      s.addAdren(value === 3 ? 18 : f && f.shotKind === 'dunk' ? 20 : 12);
      s.celebrateT = 0.9;
      const what = f && f.shotKind === 'dunk' ? 'dunks it' : value === 3 ? 'hits a three' : f && f.shotKind === 'layup' ? 'scores the layup' : 'scores';
      this.log(`${nm(s)} ${vb(s, what)}${a ? ` (assist: ${nm(a)})` : ''}`);
      GK.emit('score', { s, value, team, assist: a, f });
      GK.emit('crowd', 'cheer');
      if (value === 3) GK.emit('banner', { text: '3 POINTS', sub: nm(s), kind: 'score' });
      const buzzer = f && f.clockLeft != null && m.clock <= 0;
      if (buzzer) GK.emit('banner', { text: 'BUZZER BEATER!', sub: nm(s), kind: 'big' });
      if (m.foulPending) { this.applyPendingFoul(true); return; } // and-one
      // the other team inbounds from under the basket that was just scored on (half court: checks it up top)
      if (C.half) { this.dead(1.0, { type: 'check', team: this.opp(team) }); return; }
      this.dead(0.9, { type: 'inbound', team: this.opp(team), spot: { x: f.side === 0 ? -0.6 : C.L + 0.6, y: C.hoopY + GK.rand(-2.2, 2.2) }, baseline: true });
    }
    // ---------------------------------------------------------------- catching, rebounds, loose balls
    pickupTick() {
      const m = this.m, ball = m.ball;
      if (ball.holder || ball.state === 'dead' || m.phase === 'ft' && !m.ftLive) return;
      const f = ball.flight;
      if (f && f.kind === 'shot' && !f.done) return; // only blocks/goaltends touch a shot in flight
      if (f && f.kind === 'swish') return;
      let best = null, bestScore = -1;
      for (const p of m.players) {
        if (p.state === 'down' || p.state === 'shoot' || p.state === 'layup' || p.benched || p.noPickT > 0) continue;
        if (f && f.kind === 'pass' && p === f.from && f.t < 0.25) continue;
        const hd = Math.hypot(p.x - ball.x, p.y - ball.y);
        const reachR = 0.55 + (p.in.stance ? 0.2 : 0) + (p.z > 0.1 ? 0.12 : 0) + (p.catchT > 0 ? 0.35 : 0) + (f && f.kind === 'pass' && f.to === p ? 0.35 : 0);
        if (hd > reachR || ball.z > p.reach + 0.25 || ball.z < 0.05) continue;
        if (f && f.kind === 'pass' && !f.free) {
          if (p.team === f.from.team) { // teammates catch (the intended one always; others usually)
            const sc = p === f.to ? 10 : 2 - hd;
            if (sc > bestScore) { bestScore = sc; best = p; }
          } else if (!f.untouchable && !f.rolled.has(p) && hd < 0.38 + (p.in.stance ? 0.25 : 0) + (p.z > 0.1 ? 0.1 : 0)) {
            f.rolled.add(p);
            // soft passes hang in the air; a better defender than the passer reads them
            const chance = 0.03 + p.rating('steal') / 520 + (p.in.stance ? 0.1 : 0) + (p.z > 0.1 ? 0.08 : 0) + (f.lob ? -0.04 : 0) - (f.T < 0.45 ? 0.04 : 0) + (f.speed ? GK.clamp((10 - f.speed) * 0.014, -0.05, 0.08) : 0) + (p.rating('steal') - f.from.rating('pass')) / 400 + (GK.isPS(p, 'general') ? 0.1 : 0) - (GK.isPS(f.from, 'phantom') ? 0.08 : 0);
            const duo = f.from.zoneT > 0 && f.to && f.to.zoneT > 0; // Double Zone: their passes can't be read
            if (!duo && Math.random() < chance) { this.intercept(p, f); return; }
          }
          continue;
        }
        // loose ball / rebound: the closest, most active hands win
        const crash = GK.isPS(p, 'hustler') || GK.isPS(p, 'energy') || GK.isPS(p, 'runner') || GK.isPS(p, 'wall') ? 0.35 : 0;
        const sc = 3 - hd + GK.sk(p.rating('rebound')) * 0.55 + (p.str - 1) * 0.35 + crash + (GK.sp && GK.sp.has(p, 'tipout') ? 1.4 : 0) + (p.z > 0.1 ? 0.4 : 0) + (p.catchT > 0 ? 0.6 : 0) + Math.random() * 0.5;
        if (sc > bestScore) { bestScore = sc; best = p; }
      }
      if (!best) return;
      // a bullet from close range (or into a guy who's off balance) can bounce right off the hands
      if (f && f.kind === 'pass' && !f.free && best.team === f.from.team && !f.fumbleRolled) {
        f.fumbleRolled = true;
        const hands = (best.rating('handle') + best.rating('iq')) / 2, comfy = 8 + (f.dist || 6) * 0.55 + (GK.sk(best.rating('handle')) - 1) * 6;
        let fb = GK.clamp((f.speed - comfy) / 12, 0, 0.6) * (1.3 - hands / 100) + (best.staggerT > 0 ? 0.2 : 0) + (best.state === 'jump' ? 0.05 : 0);
        if (Math.random() < fb) {
          ball.flight = { kind: 'loose' }; ball.state = 'loose'; ball.lastTouch = best;
          ball.vx = -ball.vx * 0.25 + GK.rand(-1.2, 1.2); ball.vy = -ball.vy * 0.25 + GK.rand(-1.2, 1.2); ball.vz = GK.rand(1, 2.2);
          this.log(`${nm(best)} can't handle ${nm(f.from)}'s pass`); GK.emit('sfx', 'bounce');
          if (!best.user) best.say(GK.pick(['Too hard!', 'Whoa—', 'Easy!']), 1); else GK.emit('toast', 'It bounced off your hands');
          if (f.from.user) GK.emit('toast', `Too hard for ${nm(best)} — hold SHOOT shorter`);
          return;
        }
      }
      const how = f && f.kind === 'pass' && !f.free ? (best.team === f.from.team ? 'catch' : 'steal') : m.lastShot ? 'rebound' : 'loose';
      if (how === 'catch' && m.phase === 'inbound') { ball.give(best, 'catch'); GK.emit('sfx', 'catch'); return; }
      if (how === 'rebound' && GK.qte && GK.qte.reboundCheck(m, best)) return; // a scramble duel decides it
      ball.give(best, how);
      GK.emit('sfx', 'catch');
    }
    intercept(p, f) {
      const m = this.m;
      const from = f.from;
      m.ball.give(p, 'steal');
      p.st.stl++; (from.st.tov++, GK.zoneEvent(from, 'tov')); p.addAdren(14); GK.zoneEvent(p, 'steal'); GK.memo('INT', p, from);
      GK.emit('banner', { text: 'STOLEN!', sub: nm(p) + ' reads the pass', kind: 'big' }); GK.emit('crowd', 'cheer'); GK.cine('steal', p);
      this.log(`${nm(p)} ${vb(p, 'intercepts')} ${from.user ? 'your' : nm(from) + '\'s'} pass`);
      if (from.user) m.events.push({ kind: 'turnover', t: m.clock });
      if (m.phase === 'inbound') m.phase = 'live';
    }
    // checked every frame of the lunge (the field rides with you); returns true once it's decided. `final` = last frame.
    resolveSteal(p, final = true) {
      const m = this.m, ball = m.ball, h = ball.holder;
      const fx = Math.cos(p.stealAng), fy = Math.sin(p.stealAng);
      const grow = (1 + 0.25 * p.zoneK) * (0.8 + 0.2 * GK.sk(p.radar.defence)) * (p.stealReach || 1);
      const inCone = (x, y, range) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); return d < range * grow && (dx * fx + dy * fy) / (d || 1) > Math.cos(Math.PI / 4 * (1 + 0.15 * p.zoneK)); };
      const f = ball.flight;
      // a shot that JUST left his hands: tip it right out of the air
      if (!h && f && f.kind === 'shot' && !f.done && f.t < 0.22 && f.shooter.team !== p.team && inCone(ball.x, ball.y, 1.5) && ball.z < p.reach + 0.6) {
        if (!p._tipTry) { p._tipTry = true; if (Math.random() < 0.3 + (GK.sk(p.rating('steal')) - 1) * 0.2) { this.block(ball, f, p); this.airSteal(p, f.shooter, 'TIPPED!'); return true; } }
      }
      // a pass flying through your reach
      if (!h && f && f.kind === 'pass' && !f.untouchable && f.from.team !== p.team && inCone(ball.x, ball.y, 1.4) && ball.z < p.reach + 0.3) {
        if (!p._passTry) { p._passTry = true; if (Math.random() < 0.45 + p.rating('steal') / 220) { this.intercept(p, f); return true; } }
      }
      const done = (off) => { p.offT = off; p.stealMissed(); p._tipTry = p._passTry = false; return true; };
      if (!h || h.team === p.team) return final ? done(0.3) : false;
      const ballIn = inCone(ball.x, ball.y, 1.3), bodyIn = inCone(h.x, h.y, 1.1);
      if (!ballIn && !bodyIn) return final ? done(0.45) : false;
      p._tipTry = p._passTry = false;
      if (h.invulnT > 0 && !(GK.sp && GK.sp.has(p, 'spider'))) { p.offT = 0.55; p.stealMissed(); GK.emit('fx', { kind: 'whiff', x: p.x, y: p.y }); p.stagger(0.55, 0.12 + (GK.sk(h.rating('handle')) - GK.sk(p.rating('perD'))) * 0.2, h); return true; } // crossed over
      if (ballIn && GK.qte && GK.qte.stealCheck(m, p, h)) return true; // a timing duel instead
      this.stealRoll(p, h, ballIn, bodyIn);
      return true;
    }
    stealProb(p, h, ballIn) {
      const airborne = (h.state === 'shoot' || h.state === 'layup') && h.z > 0.05 && !h.released;
      const behind = Math.cos(GK.angDiff(h.face, Math.atan2(p.y - h.y, p.x - h.x))) < -0.4;
      const aware = !h.user && h.brain.iq > 0.6; // smart handlers feel the second defender coming from behind
      let prob = 0.2 + (GK.sk(p.rating('steal')) - GK.sk(h.rating('handle'))) * 0.18 + (h.dribHold ? 0.18 : 0) + (h.dashT > 0 ? 0.18 : 0) + (h.state === 'gather' ? -0.05 : 0) + (!h.dribbling && h.state !== 'gather' ? -0.04 : 0) + (behind ? (aware ? 0.05 : 0.12) : 0) - 0.15 * h.zoneK - (h.in.stance ? 0.14 : 0) + (airborne ? 0.08 : 0);
      if (!ballIn) prob *= 0.3;
      return GK.clamp(prob, 0.03, 0.8);
    }
    // outcome: 'steal' | 'poke' | 'stun' | 'push' | null (roll it)
    stealRoll(p, h, ballIn, bodyIn, outcome, viaQte) {
      const m = this.m, ball = m.ball, fx = Math.cos(p.stealAng), fy = Math.sin(p.stealAng);
      const airborne = (h.state === 'shoot' || h.state === 'layup') && h.z > 0.05 && !h.released;
      if (!outcome) outcome = Math.random() < this.stealProb(p, h, ballIn) ? (Math.random() < 0.65 || airborne ? 'steal' : 'poke') : null;
      if (outcome === 'steal') {
        GK.emit('sfx', 'steal');
        p.st.stl++; h.st.tov++; GK.zoneEvent(h, 'tov'); p.addAdren(14); h.addAdren(-5); GK.zoneEvent(p, 'steal'); GK.memo('STL', p, h);
        if (h.user) m.events.push({ kind: 'turnover', t: m.clock });
        this.log(viaQte ? `${nm(p)} wins the timing duel and strips ${nm(h)} (steal)` : `${nm(p)} steals it from ${nm(h)}`);
        if (viaQte) h.freeze(2);
        ball.give(p, 'steal');
        if (airborne) this.airSteal(p, h, 'SNATCHED!');
        else { GK.emit('banner', { text: 'STEAL!', sub: nm(p), kind: 'big' }); GK.emit('crowd', 'cheer'); GK.cine('steal', p); }
        return;
      }
      if (outcome === 'poke' || outcome === 'push') { // knocked loose: a scramble — the handler can't grab it straight back
        GK.emit('sfx', 'steal');
        ball.drop(h); const k = outcome === 'push' ? 3.4 : 2.6; ball.vx = fx * k + GK.rand(-0.8, 0.8); ball.vy = fy * k + GK.rand(-0.8, 0.8); ball.vz = 1.2; ball.lastTouch = p;
        ball.poke = { by: p, from: h }; h.noPickT = 0.55; h.stagger(0.2);
        GK.emit('banner', { text: outcome === 'push' ? 'LOOSE BALL!' : 'POKED LOOSE!', sub: nm(p), kind: 'ref' });
        return;
      }
      if (outcome === 'stun') { // he read you: you're frozen — maybe on the floor
        p.offT = 0.9; p.stagger(0.9, viaQte ? 0 : 0.3 + (GK.sk(h.rating('handle')) - 1) * 0.2, h); h.boostT = Math.max(h.boostT, 0.5); p.stealMissed();
        if (viaQte) { p.freeze(2); this.log(`${nm(h)} wins the timing duel and leaves ${nm(p)} frozen (steal denied)`); }
        return;
      }
      // missed the ball, hit the arm: reach-in foul?
      if (bodyIn && Math.random() < (0.12 + p.brain.aggression * 0.18) * GK.settings.refStrict * (GK.isPS(p, 'stay') ? 0.4 : 1)) { this.foul(p, h, 'reach-in'); return; }
      p.offT = 0.45; p.stealMissed();
    }
    // the ball taken off a player in the air (or tipped right off his fingertips): freeze, shake, black bars
    airSteal(p, h, text) {
      GK.cine('airsteal', p); GK.emit('banner', { text, sub: `${nm(p)} on ${nm(h)}`, kind: 'big' }); GK.emit('crowd', 'ooh'); GK.memo('AIR', p, h);
      GK.emit('fx', { kind: 'star', x: p.x, y: p.y, z: 2, n: 10, spd: 3 });
    }
    // ---------------------------------------------------------------- contact (from the collision step)
    contact(a, b, vrel) {
      const m = this.m; if (m.phase !== 'live' || a.team === b.team) return;
      const ball = m.ball, strict = GK.settings.refStrict;
      const off = a.onOffense ? a : b, def = off === a ? b : a;
      const handler = ball.holder === off || off.state === 'shoot' || off.state === 'layup' || off.state === 'gather';
      const defToward = (def.vx * (off.x - def.x) + def.vy * (off.y - def.y)) / (Math.hypot(off.x - def.x, off.y - def.y) || 1);
      const offToward = (off.vx * (def.x - off.x) + off.vy * (def.y - off.y)) / (Math.hypot(off.x - def.x, off.y - def.y) || 1);
      if (handler) {
        const set = def.in.stance && def.setT > 0.25 && def.speed < 0.7;
        const restricted = C.inRestricted(def.x, def.y, off.attackSide);
        if (set && !restricted && offToward > 2.6 && Math.random() < 0.85 * strict) {
          if (Math.random() < 0.6) def.knockDown(1.0); if (vrel > 4.5 && Math.random() < 0.5) off.knockDown(0.9);
          this.foul(off, def, 'charge'); return;
        }
        if (defToward > 2.2 && vrel > 3.4 && Math.random() < 0.45 * strict) {
          if (vrel > 5 && Math.random() < 0.45) off.knockDown(0.9);
          this.foul(def, off, off.state === 'shoot' || off.state === 'layup' || off.state === 'gather' ? 'shooting' : 'blocking'); return;
        }
        return;
      }
      // off the ball: screens
      const screener = off.in.stance ? off : null;
      if (screener) {
        if (screener.speed > 1.2 && offToward > 1.2 && Math.random() < 0.55 * strict) { this.foul(screener, def, 'moving screen'); return; }
        if (def.speed > 5.2 && Math.random() < 0.3) def.knockDown(0.8); // ran full speed into a solid screen
        def.offT = Math.max(def.offT, 0.35);
        if (Math.random() < 0.3) { const mate = def.team.onCourt.find((x) => x !== def && !x.user); if (mate) mate.say(GK.pick(GK.SHOUTS.screen), 1); }
        return;
      }
      if (vrel > 7 && Math.random() < 0.4 * strict) { this.foul(defToward > offToward ? def : off, defToward > offToward ? off : def, 'pushing'); }
    }
    // ---------------------------------------------------------------- fouls & free throws
    foul(fouler, victim, kind) {
      const m = this.m, team = fouler.team, bonus = team.fouls >= 4; // the 5th team foul onwards = free throws
      fouler.st.pf++; team.fouls++; GK.zoneEvent(fouler, 'foul');
      const offensive = kind === 'charge' || kind === 'moving screen';
      this.whistle(kind === 'charge' ? 'OFFENSIVE FOUL' : 'FOUL', `${nm(fouler)} — ${kind}${!offensive && bonus ? ' · bonus' : ''}`);
      this.log(`Foul on ${nm(fouler)} (${kind}), ${fouler.st.pf} personal`);
      if (kind === 'charge') { victim.addAdren(15); GK.emit('crowd', 'cheer'); }
      if (fouler.user) m.events.push({ kind: 'foul', t: m.clock });
      if (fouler.st.pf >= 5) { GK.emit('banner', { text: 'FOULED OUT', sub: nm(fouler), kind: 'ref' }); fouler.fouledOut = true; }
      const ball = m.ball;
      if (offensive) {
        if (ball.holder === fouler) (fouler.st.tov++, GK.zoneEvent(fouler, 'tov'));
        if (C.half) { this.dead(1.2, { type: 'check', team: this.opp(team) }); return; }
        this.dead(1.2, { type: 'inbound', team: this.opp(team), spot: this.sideSpot(fouler.x, this.opp(team)) });
        return;
      }
      if (kind === 'shooting') {
        const f = ball.flight && ball.flight.kind === 'shot' && ball.flight.shooter === victim && !ball.flight.done ? ball.flight : null;
        if (f) { m.foulPending = { victim, value: f.value }; return; } // wait: and-one if it goes in
        const n = C.isThree(victim.x, victim.y, victim.attackSide) ? 3 : 2;
        if (ball.holder === victim) { victim.state = 'free'; victim.z = 0; victim.vz = 0; }
        this.dead(1.2, { type: 'ft', shooter: victim, n });
        return;
      }
      if (bonus) { this.dead(1.2, { type: 'ft', shooter: victim, n: 2 }); return; }
      m.shotClock = C.half ? m.shotClock : Math.max(m.shotClock, 14);
      if (C.half) { this.dead(1.2, { type: 'check', team: victim.team, keepClock: true }); return; }
      this.dead(1.2, { type: 'inbound', team: victim.team, spot: this.sideSpot(victim.x, victim.team), keepClock: true });
    }
    applyPendingFoul(made) {
      const m = this.m, fp = m.foulPending; m.foulPending = null;
      if (made) { GK.emit('banner', { text: 'AND ONE!', sub: nm(fp.victim), kind: 'big' }); this.dead(1.3, { type: 'ft', shooter: fp.victim, n: 1 }); }
      else this.dead(1.0, { type: 'ft', shooter: fp.victim, n: fp.value });
    }
    ftArrives(ball, f) {
      const m = this.m, s = f.shooter, ft = m.ft;
      s.st.fta++;
      if (f.made) { s.st.ftm++; s.st.pts++; s.team.score++; m.players.forEach((p) => (p.st.pm += p.team === s.team ? 1 : -1)); GK.emit('sfx', 'swish'); GK.emit('net', f.side); ball.flight = { kind: 'swish', t: 0, x: C.hoopX[f.side], y: C.hoopY }; ball.state = 'dead'; s.addAdren(4); }
      else { GK.emit('sfx', 'rim'); }
      this.log(`${nm(s)} ${vb(s, f.made ? 'makes' : 'misses')} free throw ${ft.i + 1} of ${ft.n}`);
      ft.i++;
      const last = ft.i >= ft.n;
      if (!last) { ft.wait = 0.9; if (!f.made) { ball.flight = { kind: 'loose', dead: true }; ball.state = 'dead'; ball.vx = GK.rand(-1, 1); ball.vy = GK.rand(-1, 1); ball.vz = 2; } return; }
      if (f.made) { this.dead(C.half ? 0.5 : 0.8, C.half ? { type: 'check', team: this.opp(s.team), live: true } : { type: 'inbound', team: this.opp(s.team), spot: { x: f.side === 0 ? -0.6 : C.L + 0.6, y: C.hoopY + GK.rand(-2, 2) }, baseline: true }); return; }
      // a missed last free throw is live: rebound!
      const away = Math.atan2(ball.y - C.hoopY, ball.x - C.hoopX[f.side]) + GK.rand(-1, 1);
      ball.flight = { kind: 'loose' }; ball.state = 'loose'; ball.vx = Math.cos(away) * GK.rand(1.5, 3); ball.vy = Math.sin(away) * GK.rand(1.5, 3); ball.vz = 3;
      m.lastShot = { shooter: s, touchedRim: true }; m.phase = 'live'; m.ftLive = true; m.ft = null;
    }
    // ---------------------------------------------------------------- violations
    violation(text, team, spot) {
      const m = this.m; if (m.phase === 'dead') return;
      const h = m.ball.holder; if (h && h.team === team) (h.st.tov++, GK.zoneEvent(h, 'tov'));
      if (h && h.user) m.events.push({ kind: 'turnover', t: m.clock });
      this.whistle(text, `${team.def.short} turnover`);
      this.log(`${text} — ${team.def.name}`);
      if (C.half) { this.dead(1.2, { type: 'check', team: this.opp(team) }); return; }
      this.dead(1.2, { type: 'inbound', team: this.opp(team), spot: spot || this.sideSpot(h ? h.x : m.ball.x, this.opp(team)) });
    }
    travel(p) { this.violation('TRAVELING', p.team, this.sideSpot(p.x, this.opp(p.team))); p.state = 'free'; }
    sideSpot(x, team) { const y = this.m.ball.y < C.hoopY ? -0.6 : C.W + 0.6; return { x: GK.clamp(x, 1, C.L - 1), y }; }

    // ---------------------------------------------------------------- dead ball → what's next
    dead(t, next) {
      const m = this.m;
      m.phase = 'dead'; m.deadT = t; m.next = next;
      m.players.forEach((p) => { p.in.stance = false; p.dribHold = false; p.cone = null; if (p.state === 'gather' || p.state === 'steal') p.state = 'free'; });
    }
    setupNext() {
      const m = this.m, n = m.next; m.next = null;
      if (m.clock <= 0 && !(n && n.type === 'ft')) { this.endOfPeriod(); return; }
      GK.emit('deadball');
      if (m.pendingTimeout != null && m.teams[m.pendingTimeout].timeouts > 0) { const ti = m.pendingTimeout; m.pendingTimeout = null; m.resumeNext = n; this.grantTimeout(ti); return; }
      GK.ai.autoSubs(m);
      if (!n) return C.half ? this.setupCheck({ team: m.teams[m.poss >= 0 ? m.poss : 0] }) : this.setupInbound({ team: m.teams[m.poss >= 0 ? m.poss : 0], spot: { x: C.L / 2, y: -0.6 }, set: true });
      if (C.half && (n.type === 'inbound' || n.type === 'tip' || n.type === 'check')) return this.setupCheck(n);
      if (n.type === 'inbound') return this.setupInbound(n);
      if (n.type === 'ft') return this.setupFT(n);
      if (n.type === 'tip') return this.setupTip();
    }
    setupInbound(n) {
      const m = this.m, team = n.team, ball = m.ball;
      if (!n.keepClock) this.newPossession(team);
      const spot = { x: GK.clamp(n.spot.x, -0.6, C.L + 0.6), y: GK.clamp(n.spot.y, -0.6, C.W + 0.6) };
      const mates = team.onCourt.filter((p) => !p.benched);
      m.phase = 'inbound'; m.inboundT = 0; m.inboundPassed = false; m.inboundWalk = false; m.inboundSpot = spot;
      // LIVE: nobody teleports — the inbounder picks the ball up and walks it to the line, everyone else runs to where
      // they need to be (a timeout, a period start or a 1v1 still set everyone up)
      if (!n.set && mates.length > 1 && m.time > 1) {
        GK.ai.assign(m);
        const cand = mates.filter((p) => !p.user && p.state !== 'down').sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y));
        const ib = (n.baseline ? cand.slice(0, 3).find((p) => p.d.pos === 'C' || p.d.pos === 'PF') : null) || cand[0];
        if (ib) { m.inbounder = ib; ib.state = 'free'; ib.vx *= 0.3; ib.vy *= 0.3; ball.give(ib, 'inbound-hold'); ib.pickedUp = true; m.inboundWalk = Math.hypot(ib.x - spot.x, ib.y - spot.y) > 0.5; if (ib.ai) ib.ai.t = 0; return; }
      }
      GK.ai.placeForInbound(m, team, spot, n.baseline);
      if (mates.length === 1) { // 1v1: you just check the ball and go
        const p = mates[0]; const s = { x: spot.x < 1 ? 1.5 : spot.x > C.L - 1 ? C.L - 1.5 : spot.x, y: GK.clamp(spot.y, 1.5, C.W - 1.5) };
        p.x = s.x; p.y = s.y; ball.give(p, 'inbound-hold'); m.phase = 'live'; return;
      }
      // the inbounder: a big after a basket, the closest otherwise — never the user unless alone
      const cand = mates.filter((p) => !p.user).sort((a, b) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(b.x - spot.x, b.y - spot.y));
      const ib = n.baseline ? (mates.filter((p) => !p.user && (p.d.pos === 'C' || p.d.pos === 'PF'))[0] || cand[0]) : cand[0];
      ib.x = spot.x; ib.y = spot.y; ib.vx = ib.vy = 0; ib.face = Math.atan2(C.hoopY - spot.y, C.L / 2 - spot.x);
      m.inbounder = ib; ball.give(ib, 'inbound-hold'); ib.pickedUp = true; m.phase = 'inbound';
    }
    // half court: check the ball at the top of the arc — it's already "cleared", play on
    setupCheck(n) {
      const m = this.m, team = n.team || m.teams[0], ball = m.ball;
      if (n.live && !n.set) {
        const mates = team.onCourt.filter((p) => !p.benched && p.state !== 'down'), hx = C.hoopX[team.attack];
        const take = mates.filter((p) => !p.user || mates.length === 1).sort((a, b) => Math.hypot(a.x - hx, a.y - C.hoopY) - Math.hypot(b.x - hx, b.y - C.hoopY))[0] || mates[0];
        if (take) { this.newPossession(team); m.cleared = false; GK.ai.assign(m); ball.give(take, 'check'); take.pickedUp = false; m.phase = 'live'; m.inbounder = null; GK.emit('toast', 'Take it back behind the arc!', 1.2); return; }
      }
      if (!n.keepClock || m.poss !== team.i) this.newPossession(team);
      m.cleared = true;
      const h = GK.ai.placeForCheck(m, team);
      ball.give(h, 'check'); h.pickedUp = false; m.phase = 'live'; m.inbounder = null;
      GK.emit('check', h);
    }
    setupFT(n) {
      const m = this.m, s = n.shooter, side = s.attackSide;
      m.phase = 'ft'; m.ft = { shooter: s, n: n.n, i: 0, wait: 1.2 }; m.ftLive = false;
      const ftx = side === 0 ? C.keyLen : C.L - C.keyLen, dir = side === 0 ? 1 : -1;
      s.x = ftx + dir * 0.2; s.y = C.hoopY; s.vx = s.vy = 0; s.face = side === 0 ? Math.PI : 0; s.state = 'free'; s.z = 0;
      GK.ai.placeForFT(m, s);
      m.ball.give(s, 'inbound-hold'); s.pickedUp = true;
      GK.emit('banner', { text: n.n === 1 ? '1 FREE THROW' : n.n + ' FREE THROWS', sub: nm(s), kind: 'ref' });
    }
    ftTick(dt) {
      const m = this.m, ft = m.ft; if (!ft) return;
      if (ft.waitingUser) return;
      if (m.ball.holder !== ft.shooter) { if (m.ball.flight && m.ball.flight.kind === 'shot') return; ft.wait -= dt; if (ft.wait <= 0) { m.ball.give(ft.shooter, 'inbound-hold'); ft.shooter.pickedUp = true; ft.wait = 0.8; } return; }
      ft.wait -= dt; if (ft.wait > 0) return;
      const shoot = (q) => { ft.waitingUser = false; const s = ft.shooter; s.shotQ = q; m.ball.launchShot(s, 'ft'); };
      if (ft.shooter.user && !m.autoplay) { ft.waitingUser = true; GK.hud.ftMeter(ft, shoot); }
      else shoot(null);
    }
    setupTip() {
      const m = this.m;
      m.phase = 'tip'; m.tipT = 0; m.poss = -1;
      GK.ai.placeForTip(m);
      const b = m.ball; b.holder = null; b.state = 'air'; b.flight = { kind: 'tip' }; b.x = C.L / 2; b.y = C.hoopY; b.z = 1.6; b.vx = 0; b.vy = 0; b.vz = 6.2;
    }
    tipTick(dt) {
      const m = this.m, b = m.ball; m.tipT += dt;
      const [j0, j1] = m.jumpers;
      for (const j of [j0, j1]) if (j && !j.user && m.tipT > 0.42 + (j.team.i ? 0.03 : 0) && j.state !== 'jump' && j.z === 0) j.jump(null);
      if (b.vz < 0 && b.z < 3.6 && !m.tipped) {
        m.tipped = true;
        const score = (j) => (j ? j.r.jump + j.r.height * 0.3 + (j.z > 0.2 ? 25 : 0) + Math.random() * 30 : -99);
        const w = score(j0) >= score(j1) ? j0 : j1;
        const mates = w.team.onCourt.filter((p) => p !== w);
        const to = mates.sort((a, c) => (a.d.pos === 'PG' ? -1 : 0) - (c.d.pos === 'PG' ? -1 : 0))[0];
        this.log(`${nm(w)} ${vb(w, 'wins')} the tip`);
        if (!to) { b.give(w, 'tip'); m.phase = 'live'; return; }
        b.flight = null; b.state = 'loose'; const a = Math.atan2(to.y - b.y, to.x - b.x), d = Math.hypot(to.x - b.x, to.y - b.y);
        b.vx = Math.cos(a) * d / 0.7; b.vy = Math.sin(a) * d / 0.7; b.vz = 1;
        b.lastTouch = w; m.phase = 'live';
      }
    }
    // ---------------------------------------------------------------- timeouts
    requestTimeout(i) {
      const m = this.m, t = m.teams[i];
      if (t.timeouts <= 0 || m.phase === 'over' || m.phase === 'timeout') return false;
      const h = m.ball.holder;
      if (m.phase === 'dead' || m.phase === 'inbound' || (h && h.team === t && m.phase === 'live')) {
        if (m.phase === 'live') { this.whistle('TIMEOUT', t.def.name); this.dead(0.6, { type: 'inbound', team: t, spot: { x: t.attack === 1 ? C.L * 0.7 : C.L * 0.3, y: C.W + 0.6 }, keepClock: true }); }
        m.pendingTimeout = i;
        if (m.phase === 'inbound') { m.resumeNext = { type: 'inbound', team: m.teams[m.poss], spot: { x: m.inbounder ? m.inbounder.x : C.L / 2, y: m.inbounder ? m.inbounder.y : -0.6 }, keepClock: true }; m.pendingTimeout = null; this.grantTimeout(i); }
        return true;
      }
      m.pendingTimeout = i; if (i === 0) GK.emit('toast', `Timeout requested — at the next dead ball`);
      return true;
    }
    grantTimeout(i) {
      const m = this.m, t = m.teams[i];
      t.timeouts--; m.phase = 'timeout'; this.opp(t).run = 0;
      m.teams.forEach((t) => t.roster.forEach((p) => { p.b1 = 100; p.gasp = false; p.b2 = Math.min(p.zoneT > 0 ? 150 : 100, p.b2 + 30); })); // a real breather: +30% second breath
      this.log(`Timeout ${t.def.name}`);
      GK.emit('timeout', t);
    }
    resumeFromTimeout() {
      const m = this.m; const n = m.resumeNext || { type: 'inbound', team: m.teams[m.poss >= 0 ? m.poss : 0], spot: { x: C.L / 2, y: C.W + 0.6 }, keepClock: true };
      m.resumeNext = null; m.next = Object.assign({}, n, { set: true }); m.phase = 'dead'; m.deadT = 0.3;
    }
    // ---------------------------------------------------------------- end of a period
    endOfPeriod() {
      const m = this.m;
      GK.emit('sfx', 'buzzer');
      if (m.teams[0].score === m.teams[1].score) {
        m.period++; m.clock = 60; m.periodStart = true; m.teams.forEach((t) => (t.fouls = Math.min(t.fouls, 4)));
        m.teams.forEach((t) => t.roster.forEach((p) => { p.b1 = 100; p.gasp = false; p.b2 = Math.min(100, p.b2 + 30); })); // the break before overtime
        GK.emit('banner', { text: 'OVERTIME', sub: 'Next basket matters', kind: 'big' }); this.log('Overtime');
        this.dead(1.6, { type: 'tip' });
        return;
      }
      m.phase = 'over';
      this.log('Final');
      GK.emit('final', m);
    }

    // ---------------------------------------------------------------- the per-frame referee
    update(dt) {
      const m = this.m, ball = m.ball;
      if (m.phase === 'timeout' || m.phase === 'over') return;
      if (m.phase === 'dead') { m.deadT -= dt; if (m.deadT <= 0) this.setupNext(); return; }
      if (m.phase === 'tip') { this.tipTick(dt); this.pickupTick(); return; }
      if (m.phase === 'ft') { this.ftTick(dt); return; }
      const live = m.phase === 'live';
      // ---- clocks (they stop on every dead ball, like the last two minutes of a real game)
      if (live) {
        m.clock -= dt; m.time += dt;
        if (m.poss >= 0 && !m.scOff && !(ball.flight && ball.flight.kind === 'shot')) m.shotClock -= dt;
        if (m.clock <= 0) {
          m.clock = 0;
          if (ball.flight && ball.flight.kind === 'shot' && !ball.flight.done && ball.flight.clockLeft > 0) { /* shot is up: let it land */ }
          else { this.endOfPeriod(); return; }
        }
        if (m.shotClock <= 0 && m.poss >= 0) {
          m.shotClock = 0;
          if (!(ball.flight && ball.flight.kind === 'shot')) { this.violation('SHOT CLOCK', m.teams[m.poss]); return; }
        }
      }
      if (m.phase === 'inbound') {
        if (m.inbounder && ball.holder === m.inbounder && !m.inboundWalk) { m.inboundT += dt; if (m.inboundT > 5) { this.violation('5 SECONDS', m.inbounder.team, { x: m.inbounder.x, y: m.inbounder.y }); return; } }
      }
      this.pickupTick();
      if (m.phase !== 'live') return;
      const h = ball.holder;
      // ---- out of bounds
      if (h && !C.inBounds(h.x, h.y)) { this.whistle('OUT OF BOUNDS', `${h.team.def.short} turnover`); this.log(`${nm(h)} ${vb(h, 'steps')} out of bounds`); (h.st.tov++, GK.zoneEvent(h, 'tov')); if (h.user) m.events.push({ kind: 'turnover', t: m.clock }); this.dead(1.1, { type: 'inbound', team: this.opp(h.team), spot: { x: GK.clamp(h.x, -0.6, C.L + 0.6), y: GK.clamp(h.y, -0.6, C.W + 0.6) } }); return; }
      const inFlight = ball.flight && (ball.flight.kind === 'shot' || ball.flight.kind === 'pass') && !ball.flight.free && !ball.flight.done;
      if (!h && ball.z < 0.35 && !inFlight && !C.inBounds(ball.x, ball.y) && ball.state !== 'dead') {
        const last = ball.lastTouch, team = last ? this.opp(last.team) : m.teams[0];
        if (GK.debug) GK.debug.push({ oob: ball.flight ? ball.flight.kind + (ball.flight.free ? '-free' : '') : 'none', lastShot: !!m.lastShot, z: ball.z.toFixed(2), v: Math.hypot(ball.vx, ball.vy).toFixed(1), x: ball.x.toFixed(1), y: ball.y.toFixed(1), last: last && last.id });
        this.whistle('OUT OF BOUNDS', `${team.def.short} ball`); this.log(`Out of bounds off ${last ? nm(last) : 'someone'}`);
        this.dead(1.1, { type: 'inbound', team, spot: { x: GK.clamp(ball.x, -0.6, C.L + 0.6), y: GK.clamp(ball.y, -0.6, C.W + 0.6) } }); return;
      }
      // ---- half court: the ball is "cleared" once a player of the team in possession has it behind the arc
      if (C.half) { if (h && m.poss === h.team.i && !m.cleared && C.isThree(h.x, h.y, h.attackSide)) { m.cleared = true; if (h.user) GK.emit('toast', 'Cleared ✓'); } return; }
      // ---- backcourt rules for the team with the ball
      if (h && m.poss === h.team.i) {
        const front = C.frontcourt(h.x, h.attackSide);
        if (front) m.inFront = true;
        else if (m.inFront && !(m.lastPass && m.lastPass.from.team !== h.team)) { if (GK.debug) GK.debug.push({ bc: h.id, x: h.x.toFixed(1), side: h.attackSide, lastPass: m.lastPass && m.lastPass.from.id, how: m.lastHow, plan: h.ai && h.ai.plan, st: h.state, vx: h.vx.toFixed(1) }); this.violation('BACKCOURT', h.team, { x: C.L / 2, y: -0.6 }); return; }
        if (!m.inFront) { m.backT += dt; if (m.backT > 8) { this.violation('8 SECONDS', h.team, { x: C.L / 2, y: -0.6 }); return; } }
        // ---- three seconds in the key
        for (const p of h.team.onCourt) {
          const inKey = C.inKey(p.x, p.y, p.attackSide) && m.inFront;
          p.keyT = inKey && !(p === h && (p.state === 'gather' || p.state === 'shoot' || p.state === 'layup')) ? p.keyT + dt : 0;
          if (p.keyT > 3) { this.violation('3 SECONDS', p.team, { x: p.attackSide === 1 ? C.L - 4 : 4, y: -0.6 }); p.keyT = 0; return; }
        }
      }
    }
  }
  GK.Ref = Ref;
})(window.GK);
