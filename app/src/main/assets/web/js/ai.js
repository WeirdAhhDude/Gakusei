// Gakusei — team AI. Every NPC (and the user in autoplay) gets an "intent" (move target, sprint, stance) and
// fires the same actions the user can. Decisions are driven by ratings + brain traits + the team's tactic, so
// a greedy scorer shoots more, a disciplined captain moves the ball, a lazy talent walks back on defense.
// A future AI layer only has to change brain values / tactics; this file turns them into basketball.
'use strict';
(function (GK) {
  const C = GK.COURT;
  const A = (GK.ai = {});
  const M = () => GK.match;

  // ---------------------------------------------------------------- evaluation helpers
  const opps = (p) => M().players.filter((o) => o.team !== p.team && !o.benched);
  const mates = (p) => p.team.onCourt.filter((o) => o !== p && !o.benched);
  // (misdirection: nobody really keeps track of the Invisible Passer — he always looks a step more open than he is)
  A.openness = (p, x = p.x, y = p.y) => { let d = 9; for (const o of opps(p)) d = Math.min(d, Math.hypot(o.x - x, o.y - y) * (o.state === 'down' ? 3 : 1)); return d + (ps(p, 'phantom') ? 1.3 : 0) + (GK.hasTrait && GK.hasTrait(p.d, 'ghost') ? 0.4 : 0) + (GK.sp && GK.sp.has(p, 'misdirect') ? 4 : 0) + (GK.sp && GK.sp.has(p, 'catchshoot') ? 2.5 : 0); };
  A.shotValue = (p, x = p.x, y = p.y, open = A.openness(p, x, y)) => {
    const side = p.attackSide, d = C.distHoop(x, y, side), m = M();
    if (!C.frontcourt(x, side) && d > 9) return 0;
    if (C.half && m && !m.cleared && m.poss === p.team.i) return 0; // half court: clear it first
    const three = C.isThree(x, y, side), r = (k) => p.rating(k);
    let prob = d < 1.8 ? 0.62 + (r('finish') - 60) / 160 : d < 3 ? 0.56 + (r('mid') - 60) / 180 : !three ? 0.5 - (d - 3) * 0.012 + (r('mid') - 60) / 170 : d < 8.2 ? 0.385 - (d - 6.75) * 0.03 + (r('three') - 60) / 160 : 0.12;
    prob += open < 0.8 ? -0.18 : open < 1.4 ? -0.1 : open < 2.2 ? -0.03 : 0.04;
    if (p.stamina < 25) prob -= 0.05;
    if (p.zoneT > 0) prob += 0.15 * p.zoneK;
    let v = Math.max(0, prob) * (three ? 3 : 2);
    // a three is a coin flip: real players take it open, or if they're shooters — contested threes are bad shots
    if (three) v -= 0.16 + (open < 1.6 ? 0.3 : 0) - (r('three') - 60) / 90;
    return v;
  };
  A.laneRisk = (from, to) => {
    let risk = 0;
    for (const o of opps(from)) {
      const s = GK.segDist(o.x, o.y, from.x, from.y, to.x, to.y);
      if (s.t < 0.08 || s.t > 0.98) continue;
      const reach = 0.7 + (o.in.stance ? 0.3 : 0) + o.rating('steal') / 300;
      if (s.d < reach) risk += (reach - s.d) / reach * (0.6 + o.brain.aggression * 0.4);
    }
    return GK.clamp(risk, 0, 1);
  };
  // aware players with near-max adrenaline play toward their own Zone trigger
  const chasing = (p, st) => p.d.zoneAware && !p.user && (p.d.triggers || []).includes(st) && p.adren >= 70 && !(p.zoneT > 0);
  A.chasing = chasing;
  // triggers only matter for the Zone — how someone PLAYS comes from their playstyle (and a few personality traits)
  const ps = (p, id) => GK.isPS(p, id);
  const has = () => false;
  A.has = (p, st) => (p.d.triggers || []).includes(st);
  // ---------------------------------------------------------------- opinions: who you like passing to
  // toward the player it's trust; between NPCs a fixed liking per pair (and mood). Humble players pass anyway; the
  // invisible passer / floor general / tempo guard / high-post hub care much less; the unpredictable scorer cares a lot.
  const pairHash = (a, b) => { let x = 0; const s0 = a < b ? a + b : b + a; for (let i = 0; i < s0.length; i++) x = (x * 31 + s0.charCodeAt(i)) | 0; return ((x >>> 0) % 1000) / 1000; };
  // what someone thinks of you: in the story it's your bond with them (and your reputation); in quick play, trust
  const storyBond = (p) => { const P = GK.people, S = GK.story && GK.story.S; if (!P || !S || GK.mode !== 'story-match') return null; const st = P.st(p.id.replace(/_2$/, '')); return st ? st.bond : null; };
  A.opinion = (p, o) => {
    if (o.user) { const b = storyBond(p); if (b != null) return GK.clamp(b / 45 + Math.min(0, GK.rep.score()) / 140, -1, 1); return GK.clamp(0.35 + (p.d.trust - 0.5) * 1.2 + (p.trustDelta || 0) * 2, -1, 1); } // quick play: a decent standing to start with
    const r = GK.relOf && GK.relOf(p.id.replace(/_2$/, ''), o.id.replace(/_2$/, '')); // canon feelings (Kise ↔ Haizaki…)
    if (r) return GK.clamp(r.v / 55 + (p.d.mood || 0) * 0.2, -1, 1);
    return GK.clamp((pairHash(p.id, o.id) - 0.5) * 0.9 + (p.d.mood || 0) * 0.2, -1, 1);
  };
  // how much feelings get in the way of passing: the win-first, kind, team-first players barely care; the proud, selfish,
  // hot-tempered ones care a lot (it comes from their temperament and traits, not from which school they're at)
  const TEAMFIRST = { floorGeneral: 0.7, workhorse: 0.8, gentleGiant: 0.8, coldPro: 0.5, nervousRookie: 0.7, scorer: 0.3, hothead: 0.25, lazyTalent: 0.35, bot: 0.5 };
  A.teamFirst = (p) => { let t = TEAMFIRST[p.d.preset] != null ? TEAMFIRST[p.d.preset] : 0.5; const tr = (k) => GK.hasTrait && GK.hasTrait(p.d, k); if (tr('teamfirst')) t += 0.45; if (tr('kind')) t += 0.2; if (tr('leader')) t += 0.15; if (tr('polite')) t += 0.08; if (tr('proud')) t -= 0.25; if (tr('selfish')) t -= 0.35; if (tr('hotheaded')) t -= 0.12; if (tr('wary')) t -= 0.08; if (tr('lazy')) t -= 0.08; return GK.clamp(t, 0, 1); };
  const opinionW = (p) => (ps(p, 'phantom') || ps(p, 'general') || ps(p, 'tempo') || ps(p, 'hiPost') ? 0.1 : ps(p, 'wild') ? 0.7 : 0.4) * (0.35 + p.brain.ego) * (1 - 0.92 * A.teamFirst(p));
  A.openTeammates = (p) => mates(p).map((o) => ({ p: o, openness: A.openness(o), value: A.shotValue(o) })).sort((a, b) => b.value - a.value);
  const listens = (p, extra = 0) => {
    const b = p.brain, m = M(), myScore = p.team.score - M().teams[1 - p.team.i].score;
    const pr = 0.22 + b.discipline * 0.38 + (p.d.trust + (p.trustDelta || 0)) * 0.38 - b.ego * b.greed * 0.3 + (p.d.mood || 0) * 0.2 - (myScore < -8 ? b.temper * 0.15 : 0) + extra;
    return Math.random() < GK.clamp(pr, 0.05, 0.95) && !(m && p.cramp);
  };
  A.listens = listens;

  // ---------------------------------------------------------------- formations (relative to the attacking hoop)
  const FORM = {
    5: [[8.2, 0.6], [6.9, -5.4], [6.4, 5.6], [1.0, -6.6], [2.6, 3.4]],
    4: [[8.0, 0], [6.2, -5.4], [6.0, 5.5], [2.2, 3.0]],
    3: [[7.8, 0], [5.9, -5.4], [2.4, 3.4]],
    2: [[7.6, 0], [5.6, -5.0]],
    1: [[7.2, 0]],
  };
  const POS_ORDER = { PG: 0, G: 0, SG: 1, SF: 2, F: 2, PF: 3, C: 4 };
  A.order = (players) => players.slice().sort((a, b) => (POS_ORDER[a.d.pos] != null ? POS_ORDER[a.d.pos] : 2) - (POS_ORDER[b.d.pos] != null ? POS_ORDER[b.d.pos] : 2) || b.r.height - a.r.height);
  const spotFor = (team, idx) => {
    const n = team.onCourt.length, f = FORM[Math.max(1, Math.min(5, n))][Math.min(idx, n - 1)];
    const side = team.attack, dir = side === 1 ? -1 : 1;
    return { x: C.hoopX[side] + dir * f[0], y: C.hoopY + f[1] };
  };
  A.spotFor = spotFor;

  // ---------------------------------------------------------------- team setup per possession
  A.assign = function (m) {
    // man-to-man matchups by position order
    for (const t of m.teams) {
      const mine = A.order(t.onCourt), theirs = A.order(m.teams[1 - t.i].onCourt);
      mine.forEach((p, i) => { p.man = theirs[i] || theirs[theirs.length - 1]; p.spotIdx = i; });
    }
    // your picks override the defaults (a pick that's no longer on the floor is ignored)
    const mu = m.matchups || {}, home = m.teams[0], away = m.teams[1];
    for (const p of home.onCourt) { const o = away.onCourt.find((q) => q.id === mu[p.id]); if (o) { const clash = home.onCourt.find((q) => q !== p && q.man === o); if (clash) clash.man = p.man; p.man = o; } }
    // the opponents mirror: whoever you mark marks you back where it makes sense
    for (const o of away.onCourt) { const mine = home.onCourt.find((p) => p.man === o); if (mine && !away.onCourt.some((q) => q !== o && q.man === mine)) o.man = mine; }
  };
  A.teamState = (t) => (t.ai = t.ai || { offense: 'motion', defense: 'man', until: {}, screen: null, cutter: null, actT: 3 });

  // ---------------------------------------------------------------- dead-ball placements
  A.assign0 = null;
  A.placeForInbound = function (m, team, spot, baseline) {
    A.assign(m);
    const other = m.teams[1 - team.i];
    team.onCourt.forEach((p) => { const s = spotFor(team, p.spotIdx); const back = baseline ? GK.lerp(s.x, C.L / 2, 0.55) : s.x; teleport(p, back, s.y); });
    other.onCourt.forEach((p) => { const man = p.man; const h = C.hoop(p.defendSide); teleport(p, man ? GK.lerp(man.x, h.x, 0.35) : h.x, man ? GK.lerp(man.y, h.y, 0.35) : h.y); });
  };
  // half court: the team with the ball checks it at the top of the arc, the defense picks up its men
  A.placeForCheck = function (m, team) {
    A.assign(m);
    const other = m.teams[1 - team.i], hx = C.hoopX[team.attack], dir = team.attack === 1 ? -1 : 1;
    const mates = A.order(team.onCourt.filter((p) => !p.benched));
    const h = (team.i === 0 && mates.find((p) => p.user && !m.autoplay)) || mates[0];
    const rest = mates.filter((p) => p !== h);
    teleport(h, hx + dir * 7.9, C.hoopY); h.face = Math.atan2(0, -dir);
    const spots = [[5.6, -4.6], [5.6, 4.6], [2.2, 3.2], [2.2, -3.2]];
    rest.forEach((p, i) => { const sp = spots[i % spots.length]; teleport(p, hx + dir * sp[0], C.hoopY + sp[1]); });
    other.onCourt.forEach((p) => { const man = p.man && p.man.team === team ? p.man : h; teleport(p, GK.lerp(man.x, hx, 0.22), GK.lerp(man.y, C.hoopY, 0.22)); p.face = Math.atan2(man.y - p.y, man.x - p.x); });
    return h;
  };
  A.placeForFT = function (m, s) {
    const side = s.attackSide, dir = side === 0 ? 1 : -1, hx = C.hoopX[side];
    const lane = [[1.75, -2.75], [1.75, 2.75], [2.6, -2.75], [2.6, 2.75], [3.45, -2.75], [3.45, 2.75]];
    const others = m.players.filter((p) => p !== s);
    const def = others.filter((p) => p.team !== s.team), off = others.filter((p) => p.team === s.team);
    const slots = [];
    def.slice(0, 2).forEach((p, i) => slots.push([p, lane[i]])); off.slice(0, 2).forEach((p, i) => slots.push([p, lane[2 + i]])); def.slice(2, 3).forEach((p) => slots.push([p, lane[4]]));
    slots.forEach(([p, [dx, dy]]) => teleport(p, (side === 0 ? 0 : C.L) + dir * dx, C.hoopY + dy));
    others.filter((p) => !slots.some(([q]) => q === p)).forEach((p, i) => teleport(p, hx + dir * 8.4, C.hoopY + (i % 2 ? 3 : -3) * (1 + Math.floor(i / 2) * 0.6)));
  };
  A.placeForTip = function (m) {
    A.assign(m);
    const j = m.teams.map((t) => A.order(t.onCourt).slice().sort((a, b) => b.r.height - a.r.height)[0]);
    m.jumpers = j; m.tipped = false;
    m.teams.forEach((t, ti) => {
      const dir = t.attack === 1 ? -1 : 1;
      t.onCourt.forEach((p, i) => {
        if (p === j[ti]) { teleport(p, C.L / 2 + dir * 0.45, C.hoopY); p.face = t.attack === 1 ? 0 : Math.PI; return; }
        const k = A.order(t.onCourt).filter((q) => q !== j[ti]).indexOf(p);
        const pos = [[2.6, -2.6], [2.6, 2.6], [-3.2, -1.8], [-3.2, 1.8]][k] || [3, 0];
        teleport(p, C.L / 2 - dir * pos[0] * -1, C.hoopY + pos[1]);
      });
    });
  };
  function teleport(p, x, y) { p.x = GK.clamp(x, -0.4, C.L + 0.4); p.y = GK.clamp(y, -0.4, C.W + 0.4); p.vx = p.vy = 0; p.state = p.state === 'down' ? 'down' : 'free'; p.z = 0; p.vz = 0; p.ai = { t: Math.random() * 0.3 }; p.in.mag = 0; p.in.stance = false; }

  // ---------------------------------------------------------------- per-frame driver
  A.update = function (m, dt) {
    if (!m.assigned) { A.assign(m); m.assigned = true; }
    for (const t of m.teams) { const ts = A.teamState(t); ts.actT -= dt; for (const k in ts.until) if (ts.until[k] < m.time) delete ts.until[k]; }
    for (const p of m.players) {
      if (p.benched) continue;
      if (p.user && !m.autoplay) continue;
      if (m.phase === 'ft' || m.phase === 'timeout' || m.phase === 'over') { p.in.mag = 0; p.in.stance = false; continue; }
      if (m.phase === 'dead') { if (!deadThink(m, p)) { p.in.mag = 0; p.in.stance = false; } else steer(p); continue; }
      p.ai = p.ai || { t: 0 };
      p.ai.t -= dt;
      if (p.ai.t <= 0) { p.ai.t = 0.14 + (1 - p.brain.iq) * 0.18 + Math.random() * 0.08; think(m, p); }
      steer(p);
    }
    shouts(m, dt);
  };
  function steer(p) {
    const g = p.ai.goal; if (!g) { p.in.mag = 0; return; }
    const dx = g.x - p.x, dy = g.y - p.y, d = Math.hypot(dx, dy);
    if (d < (g.tol || 0.25)) { p.in.mag = 0; p.in.mx = 0; p.in.my = 0; }
    else { p.in.mx = dx / d; p.in.my = dy / d; p.in.mag = Math.min(1, d / 1.1); }
    // sprint when it matters, and when you've got the legs (hustle decides how much you push)
    const wantsSprint = g.sprint && d > 2.2;
    p.in.sprint = wantsSprint && (p.stamina > 40 || (p.stamina > 20 && p.brain.hustle > 0.7) || (p.hasBall && p.stamina > 16));
    p.in.stance = !!g.stance;
    p.faceTarget = g.face || null;
  }

  // a dead ball that's about to become an inbound: everyone keeps moving (no freeze, no teleport)
  function deadThink(m, p) {
    if (GK.mlife && GK.mlife.goal(m, p)) return true;
    const n = m.next; if (!n || !(n.type === 'inbound' || n.type === 'check') || n.set || p.state === 'down') return false;
    p.ai = p.ai || { t: 0 };
    const ball = n.team === p.team;
    if (ball) { const s = spotFor(p.team, p.spotIdx); p.ai.goal = { x: GK.lerp(p.x, s.x, 0.6), y: GK.lerp(p.y, s.y, 0.6), sprint: false }; }
    else { const man = p.man && !p.man.benched ? p.man : null, h = C.hoop(p.defendSide); p.ai.goal = { x: man ? GK.lerp(man.x, h.x, 0.4) : h.x, y: man ? GK.lerp(man.y, h.y, 0.4) : h.y, sprint: Math.abs(p.x - h.x) > 9 }; }
    p.ai.goal.tol = 0.5;
    return true;
  }
  // ---------------------------------------------------------------- the brain tick
  function think(m, p) {
    const ball = m.ball, h = ball.holder, f = ball.flight;
    const ts = A.teamState(p.team);
    // free throws, tip-off, inbounds handled first
    if (m.phase === 'tip') return tipThink(m, p);
    if (m.inbounder !== p && GK.mlife && GK.mlife.goal(m, p)) return;
    if (m.phase === 'inbound') return inboundThink(m, p);
    const shotUp = f && f.kind === 'shot' && !f.done;
    const loose = !h && (!f || f.kind === 'loose' || f.free || (f.kind === 'pass' && f.from.team !== p.team && Math.hypot(ball.x - p.x, ball.y - p.y) < 2.5));
    if (shotUp) return reboundThink(m, p, f);
    // a pass is coming to me: step to the ball
    if (f && f.kind === 'pass' && !f.free && f.to === p) { p.ai.goal = { x: GK.clamp(f.x0 + f.vx * f.T, 0.4, C.L - 0.4), y: GK.clamp(f.y0 + f.vy * f.T, 0.4, C.W - 0.4), sprint: true, tol: 0.1 }; return; }
    if (loose) return looseThink(m, p);
    const offense = (h ? h.team : f && f.kind === 'pass' ? f.from.team : m.teams[m.poss] || null) === p.team;
    if (offense) { if (h === p) handlerThink(m, p, ts); else offBallThink(m, p, ts); }
    else defenseThink(m, p, ts);
  }

  function tipThink(m, p) {
    const j = m.jumpers || [];
    if (j.includes(p)) { p.ai.goal = null; return; }
    p.ai.goal = { x: p.x, y: p.y };
  }
  function inboundThink(m, p) {
    const ib = m.inbounder, ball = m.ball;
    if (p === ib) {
      p.ai.goal = null;
      if (ball.holder !== p) return;
      if (m.inboundWalk && m.inboundSpot) {
        const sp = m.inboundSpot, d = Math.hypot(sp.x - p.x, sp.y - p.y);
        if (d > 0.45) { p.ai.goal = { x: sp.x, y: sp.y, sprint: d > 6, tol: 0.3 }; return; }
        m.inboundWalk = false; p.vx = p.vy = 0; p.face = Math.atan2(C.hoopY - sp.y, C.L / 2 - sp.x); m.inboundT = 0;
      }
      if (m.inboundT < 0.7 + Math.random() * 0.6) return;
      // pass to the most open teammate (the user first if they asked for it)
      const opts = mates(p).map((o) => ({ o, sc: A.openness(o) - A.laneRisk(p, o) * 3 + (o.user && p.team.ai && p.team.ai.until.callBall ? 2 : 0) + (o.d.pos === 'PG' ? 0.4 : 0) - Math.hypot(o.x - p.x, o.y - p.y) * 0.05 }));
      opts.sort((a, b) => b.sc - a.sc);
      if (opts[0] && (opts[0].sc > 1.2 || m.inboundT > 3.2)) p.passTo(opts[0].o, opts[0].sc < 1.6);
      return;
    }
    if (ib && p.team === ib.team) {
      // get open for the inbound: come toward the ball, away from your man
      const near = Math.hypot(p.x - ib.x, p.y - ib.y);
      const s = spotFor(p.team, p.spotIdx);
      const toward = { x: GK.lerp(s.x, GK.clamp(ib.x, 1, C.L - 1), 0.45), y: GK.lerp(s.y, GK.clamp(ib.y, 1.2, C.W - 1.2), 0.45) };
      const d0 = p.man ? Math.hypot(p.man.x - toward.x, p.man.y - toward.y) : 9;
      p.ai.goal = d0 < 1.2 ? { x: toward.x + (Math.random() - 0.5) * 3, y: toward.y + (Math.random() - 0.5) * 2.5, sprint: true } : { x: toward.x, y: toward.y, sprint: near > 8 };
    } else defenseThink(m, p, A.teamState(p.team));
  }

  // ---------------------------------------------------------------- offense: the ball handler
  function handlerThink(m, p, ts) {
    if (GK.sp && GK.sp.has(p, 'direct') && !p._directDone && GK.sp.directTarget(p)) return; // the Direct Pass takes it from here
    const side = p.attackSide, hx = C.hoopX[side], dir = side === 1 ? -1 : 1, b = p.brain;
    const tac = GK.TACTICS.offense[ts.until.offense ? ts.offense2 : ts.offense] || GK.TACTICS.offense.motion;
    const dHoop = C.distHoop(p.x, p.y, side);
    const def = opps(p).sort((a, c) => GK.dist(a, p) - GK.dist(c, p))[0];
    const dDef = def ? GK.dist(def, p) : 9;
    // mid-shot / gathered: finish what you started
    if (p.state === 'gather') {
      const jumped = def && def.z > 0.2 && dDef < 1.8;
      if (p.ai.plan === 'pass' && p.ai.passTo) { p.passTo(p.ai.passTo, p.ai.lob); p.ai.plan = null; return; }
      if (jumped && p.brain.iq > 0.55 && p.meterT < 0.9) { p.ai.goal = null; return; } // let him fly by
      if (p.ai.pumpUntil > m.time) { if (!p.ai.faked) { p.ai.faked = true; p.feintT = 0.3; GK.emit('pumpfake', p); } return; }
      p.ai.faked = false;
      const windup = ps(p, 'deep') ? 0.45 : 0.12;
      if (p.meterT > windup + Math.random() * 0.25 || dHoop < 2.5) { if (p.ai.fade != null && dHoop > 2.6) p.fadeaway(p.ai.fade); p.ai.fade = null; p.shoot(null); p.ai.plan = null; }
      return;
    }
    if (p.state !== 'free') return;
    // the hustler taps the board back out; the screen setter fires the outlet before anyone gets set
    if (p.ai.outlet && m.time - p.ai.outlet < 1.2) { p.ai.outlet = null; const o = A.openTeammates(p).filter((q) => q.p.d.pos !== 'C' && A.laneRisk(p, q.p) < 0.5).sort((a, b) => b.openness - a.openness)[0]; if (o) { p.passTo(o.p, false); return; } }
    // the INVISIBLE PASSER never dribbles, never brings it up, almost never shoots: the ball touches his hands and it's
    // gone — to the open man, to the cutter, back to the point guard — before the defense even sees him
    if (ps(p, 'phantom')) {
      p.ai.heldT = (p.ai.heldT || 0) + 0.2; p.dribHold = false; p.ai.goal = null;
      if (dHoop < 1.6 && dDef > 2.2 && Math.random() < 0.5) { p.gather(); p.ai.plan = 'shoot'; return; } // a gift layup, once in a while
      const opts = A.openTeammates(p).map((q) => Object.assign(q, { risk: A.laneRisk(p, q.p) })).filter((q) => q.risk < 0.75);
      const pg = mates(p).filter((o) => !o.benched && (o.d.pos === 'PG' || o.d.pos === 'G') && o !== p)[0];
      const pick = opts.sort((a, c) => (c.value - c.risk * 0.6 + c.openness * 0.08 + (c.p.ai && c.p.ai.cut ? 0.3 : 0)) - (a.value - a.risk * 0.6 + a.openness * 0.08 + (a.p.ai && a.p.ai.cut ? 0.3 : 0)))[0];
      if (pick && (p.ai.heldT > 0.15 || !C.frontcourt(p.x, side))) { p.passTo(pick.p, pick.risk > 0.45 && GK.dist(p, pick.p) > 5); p.ai.plan = null; p.ai.heldT = 0; return; }
      if (p.ai.heldT > 0.7 && pg) { p.passTo(pg, false); p.ai.heldT = 0; return; }
      if (p.ai.heldT > 1.1) { const any = mates(p).filter((o) => !o.benched).sort((a, c) => A.laneRisk(p, a) - A.laneRisk(p, c))[0]; if (any) { p.passTo(any, true); p.ai.heldT = 0; return; } }
      p.in.stance = !!(def && dDef < 1.4); return; // hold it and protect it (no dribbling)
    }
    // just past half court with momentum going back? keep it in the frontcourt
    if (m.inFront && Math.abs(p.x - C.L / 2) < 1.6) { p.ai.goal = { x: C.L / 2 + (side === 1 ? 3 : -3), y: p.y, sprint: true }; return; }
    // half court: after a stop the ball has to go back behind the arc before you can score
    if (C.half && !m.cleared) {
      const a = Math.atan2(p.y - C.hoopY, p.x - hx), r = 7.7;
      let gx = hx + Math.cos(a) * r, gy = C.hoopY + Math.sin(a) * r;
      if (gy < 1 || gy > C.W - 1 || (side === 1 ? gx < C.L / 2 + 0.6 : gx > C.L / 2 - 0.6)) { gx = hx + dir * 7.9; gy = C.hoopY + (p.y - C.hoopY) * 0.4; }
      p.ai.goal = { x: gx, y: gy, sprint: m.shotClock < 7 }; p.ai.plan = null;
      const o = A.openTeammates(p).find((q) => C.isThree(q.p.x, q.p.y, side) && q.openness > 2.2 && A.laneRisk(p, q.p) < 0.3);
      if (o && Math.random() < 0.25) p.passTo(o.p, false);
      return;
    }
    // backcourt: bring it up
    if (!C.frontcourt(p.x, side)) {
      const s = spotFor(p.team, 0);
      let gx = s.x, gy = GK.lerp(p.y, s.y, 0.5);
      // a defender sitting in the lane up the floor: angle around him, burst past him, or hit the man already ahead
      if (def && dDef < 2.6) {
        const ahead = Math.cos(GK.angDiff(Math.atan2(def.y - p.y, def.x - p.x), Math.atan2(gy - p.y, gx - p.x))) > 0.25;
        if (ahead) {
          const away = def.y > p.y ? -1 : 1; gy = GK.clamp(p.y + away * 3.2, 1.2, C.W - 1.2); gx = p.x - dir * 3.6; // (dir points away from the rim)
          if (dDef < 1.5 && p.rushCd <= 0 && p.b1 > 25 && !p.gasp && Math.random() < 0.1 + p.rating('handle') / 900) p.rush(Math.atan2(gy - p.y, gx - p.x));
          const o = A.openTeammates(p).find((q) => C.frontcourt(q.p.x, side) && q.openness > 2.2 && A.laneRisk(p, q.p) < 0.35);
          if (o && Math.random() < 0.06 + b.iq * 0.06) { p.passTo(o.p, false); p.ai.plan = null; return; }
        }
      }
      p.ai.goal = { x: gx, y: gy, sprint: tac.pace > 0.7 || m.backT > 3 || (def && dDef < 2.6) };
      if (def && dDef < 0.9 && p.rating('handle') > 55 && Math.random() < 0.15) p.dribbleMove(Math.atan2(s.y - p.y, s.x - p.x) + (Math.random() < 0.5 ? 0.9 : -0.9));
      p.ai.plan = null; return;
    }
    // a drive in progress
    if (p.ai.plan === 'drive') {
      const help = opps(p).find((o) => o !== def && GK.segDist(o.x, o.y, p.x, p.y, hx, C.hoopY).d < 1.0 && Math.hypot(o.x - p.x, o.y - p.y) < 2.4);
      if (dHoop < 2.8) { p.gather(); p.ai.plan = 'shoot'; return; }
      if (help && Math.random() < 0.4 + b.iq * 0.4) { // kick it out to the open man
        const o = A.openTeammates(p)[0]; if (o && o.openness > 1.6) { p.passTo(o.p, false); p.ai.plan = null; return; }
        p.gather(); p.ai.plan = 'shoot'; return;
      }
      p.ai.goal = { x: hx + dir * 0.6, y: C.hoopY + (p.y - C.hoopY) * 0.3, sprint: true };
      if (def && dDef < 0.8 && p.invulnT <= 0 && Math.random() < 0.25 * (p.rating('handle') / 80)) p.dribbleMove(Math.atan2(C.hoopY - p.y, hx - p.x) + (Math.random() < 0.5 ? 0.7 : -0.7));
      return;
    }
    // a second defender sneaking up behind you while your man is in front: protect the ball
    const sneak = opps(p).find((o) => o !== def && GK.dist(o, p) < 1.6 && Math.cos(GK.angDiff(p.face, Math.atan2(o.y - p.y, o.x - p.x))) < -0.3);
    if (sneak && Math.random() < 0.25 + b.iq * 0.5) {
      const o = A.openTeammates(p).find((q) => q.openness > 1.8 && A.laneRisk(p, q.p) < 0.4);
      if (o && Math.random() < 0.6) { p.passTo(o.p, false); p.ai.plan = null; return; }
      const away = Math.atan2(p.y - sneak.y, p.x - sneak.x) + (Math.random() < 0.5 ? 0.9 : -0.9);
      if (p.invulnT <= 0 && !p.dribbleMove(away)) p.dash(away);
      return;
    }
    // the Slasher: a defender flying at him on a closeout = two hard dribbles to the rim
    if (ps(p, 'slasher') && def && def.speed > 3 && dDef < 2.6 && Math.cos(GK.angDiff(Math.atan2(def.vy, def.vx), Math.atan2(p.y - def.y, p.x - def.x))) > 0.6 && p.ai.plan !== 'drive') { p.ai.plan = 'drive'; p.dribbleMove(Math.atan2(C.hoopY - p.y, hx - p.x) + (Math.random() < 0.5 ? 0.6 : -0.6)); return; }
    // the Unpredictable Scorer: rhythm-breaking moves out of nowhere
    if (ps(p, 'wild') && def && dDef < 1.6 && Math.random() < 0.22 && p.b1 > 20) { const a = Math.atan2(C.hoopY - p.y, hx - p.x) + GK.rand(-1.6, 1.6); if (Math.random() < 0.5) p.dash(a); else p.dribbleMove(a); }
    // stars (and the special handlers) string moves together: dash → crossover → rush at the rim, or give-and-go
    const star = (p.r.handle + p.r.speed) / 2 >= 86 || ps(p, 'wild') || ps(p, 'general');
    if (star && def && dDef < 1.8 && !p.ai.combo && Math.random() < 0.35) {
      const toRim = Math.atan2(C.hoopY - p.y, hx - p.x), sgn = Math.random() < 0.5 ? 1 : -1;
      p.ai.combo = Math.random() < 0.6 ? [['dash', toRim + sgn * 1.3, 0], ['cross', toRim - sgn * 1.1, 0.28], ['rush', toRim, 0.55]] : [['dash', toRim - sgn * 1.4, 0], ['dash', toRim + sgn * 1.2, 0.25], ['cross', toRim, 0.5]];
      p.ai.comboT = 0;
    }
    if (p.ai.combo) {
      p.ai.comboT += 0.2;
      while (p.ai.combo.length && p.ai.combo[0][2] <= p.ai.comboT) {
        const [act, a] = p.ai.combo.shift();
        if (act === 'dash') p.dash(a); else if (act === 'cross') p.dribbleMove(a); else if (act === 'rush') { p.rush(a); p.ai.plan = 'drive'; }
      }
      if (!p.ai.combo.length) p.ai.combo = null;
      p.ai.goal = { x: hx + dir * 0.6, y: C.hoopY, sprint: true };
      return;
    }
    if (def && dDef < 1.2 && Math.random() < (ps(p, 'wild') || ps(p, 'general') ? 0.16 : 0.06) && p.b1 > 30) p.dash(Math.atan2(p.y - def.y, p.x - def.x) + (Math.random() < 0.5 ? 1.4 : -1.4));
    // ---- options
    const sc = m.shotClock, urgency = sc < 4 ? 1 : sc < 8 ? 0.35 : 0;
    const noise = () => (Math.random() - 0.5) * (1.1 - b.iq) * 0.5;
    let best = { kind: 'hold', v: 0.55 + (tac.pace < 0.3 && sc > 10 ? 0.25 : 0) + noise() };
    const catchShot = (ps(p, 'catchShoot') || ps(p, 'corner')) && m.lastPass && m.lastPass.to === p && m.time - m.lastPass.t < 1.5;
    const sv = A.shotValue(p) + b.greed * 0.28 + urgency * 0.7 + noise() - (m.possT < 1.5 && !catchShot ? 0.25 : 0) + (ts.until.shootIt ? 0.35 : 0) - (tac.passBias || 0) * 0.5 + (chasing(p, 'ace') ? 0.25 : 0) - (chasing(p, 'playmaker') ? 0.2 : 0) + (p.zoneT > 0 ? 0.2 : 0)
      + (ps(p, 'wild') ? 0.2 : 0) + (ps(p, 'deep') && C.distHoop(p.x, p.y, side) > 7 ? 0.25 : 0) + (catchShot && A.openness(p) > 1.6 ? 0.35 : 0) - (ps(p, 'phantom') ? 0.45 : 0) - (ps(p, 'hustler') ? 0.3 : 0) - ((ps(p, 'energy') || ps(p, 'pnrBig') || ps(p, 'anchor') || ps(p, 'wall')) && dHoop > 3 ? 0.25 : 0) + (ps(p, 'hiPost') && dHoop < 6 && dHoop > 4 && A.openness(p) > 1.8 ? 0.15 : 0) + GK.codes.shootBias(p);
    if (sv > 0.95 && sv > best.v) best = { kind: 'shoot', v: sv };
    // passes
    for (const o of mates(p)) {
      if (o.benched || o.state === 'down' || GK.codes.frozenOut(p, o)) continue;
      const risk = A.laneRisk(p, o), d = GK.dist(p, o);
      if (!C.frontcourt(o.x, side) || d > 16) continue;
      if (risk > 0.5 && urgency < 1) continue;
      let v = A.shotValue(o) * (1 - risk * 0.9) - risk * 0.5 + (tac.passBias || 0) - d * 0.015 - b.greed * 0.22 + noise();
      if (o.user && ts.until.feedUser) v += 0.45;
      if (o.user && GK.mode !== 'story-match' && A.openness(o) > 1.6) v += 0.12; // quick play: you're one of them — open, you get looked at
      v += GK.codes.passBias(p, o);                  // what they agreed to in a talk
      if (o.zoneT > 0) v += 0.2 + 0.4 * A.teamFirst(p) + 0.2 * A.opinion(p, o); // he's in the Zone: most will look for him — but it's still their call
      if (chasing(p, 'playmaker') && A.shotValue(o) > 0.9) v += 0.3;
      if (ps(p, 'phantom') || ps(p, 'general') || ps(p, 'hiPost')) v += 0.28; else if (ps(p, 'tempo')) v += 0.15; else if (ps(p, 'wild') || ps(p, 'runner')) v -= 0.12; // passers pass, scorers score
      if (ps(o, 'phantom') && A.openness(o) > 1.4) v += 0.22 + (1 - A.shotValue(o)) * 0.3; // the ball goes through him: he redirects it to the open man
      if (ps(p, 'hiPost') && o.ai && o.ai.cut) v += 0.25; // finds the cutter
      v += A.opinion(p, o) * opinionW(p) * 0.5;        // who he likes (or doesn't) passing to
      if (o.user && ts.until.callBall && ts.callBallFrom === 'user') v += 0.5;
      if (tac.inside && (o.d.pos === 'C' || o.d.pos === 'PF') && C.distHoop(o.x, o.y, side) < 3.5) v += 0.3;
      if (A.openness(o) > 3) v += 0.12;
      if (v > best.v) best = { kind: 'pass', v, o, lob: risk > 0.45 && d > 5 };
    }
    // drive: is there a lane?
    const lane = !opps(p).some((o) => GK.segDist(o.x, o.y, p.x, p.y, hx, C.hoopY).d < 0.85 && Math.hypot(o.x - p.x, o.y - p.y) < 4.5);
    const beaten = def && C.distHoop(def.x, def.y, side) > dHoop + 0.3;
    if (dHoop < 9) {
      const dv = ((lane || beaten ? 1.25 : 0.55) * (0.6 + p.rating('finish') / 160) + b.aggression * 0.2 + (ts.until.drive ? 0.4 : 0) + noise() - (p.stamina < 20 ? 0.3 : 0)) * (ps(p, 'catchShoot') || ps(p, 'corner') || ps(p, 'deep') ? 0.35 : ps(p, 'slasher') || ps(p, 'wild') || ps(p, 'runner') ? 1.2 : ps(p, 'phantom') ? 0.4 : 1);
      if (dv > best.v) best = { kind: 'drive', v: dv };
    }
    // ---- act
    if (best.kind === 'shoot') {
      p.gather(); p.ai.plan = 'shoot';
      if (dDef < 1.3 && b.iq > 0.6 && Math.random() < (ps(p, 'corner') ? 0.5 : 0.25)) p.ai.pumpUntil = m.time + 0.5;
      // a fadeaway off a close defender (the unpredictable scorer lives on them)
      if (def && dDef < 1.4 && dHoop > 3 && Math.random() < (ps(p, 'wild') ? 0.65 : p.rating('handle') > 70 ? 0.15 : 0.05)) p.ai.fade = Math.atan2(p.y - def.y, p.x - def.x) + GK.rand(-0.7, 0.7);
      return;
    }
    if (best.kind === 'pass') { p.passTo(best.o, best.lob); p.ai.plan = null; return; }
    if (best.kind === 'drive') {
      p.ai.plan = 'drive';
      if (def && dDef < 1.1 && p.rating('handle') > 55 && Math.random() < 0.55) p.dribbleMove(Math.atan2(C.hoopY - p.y, hx - p.x) + (Math.random() < 0.5 ? 0.8 : -0.8));
      return;
    }
    // hold: probe with the dribble, use the screen, stay out of the corners and the 3-second lane
    const s = spotFor(p.team, p.spotIdx);
    const wob = { x: s.x + Math.cos(m.time * 0.9 + p.d.num) * 1.4, y: s.y + Math.sin(m.time * 0.7 + p.d.num) * 1.8 };
    if (ts.screen && ts.screen.for === p && ts.screen.set) { const sc0 = ts.screen.by; wob.x = sc0.x + dir * 1.2; wob.y = sc0.y + (sc0.y > p.y ? 1.8 : -1.8); }
    p.ai.goal = { x: GK.clamp(wob.x, 1, C.L - 1), y: GK.clamp(wob.y, 1.2, C.W - 1.2), sprint: false };
    if (def && dDef < 1.1 && chasing(p, 'emperor') && Math.random() < 0.3 && p.stamina > 20) p.dribbleMove(Math.atan2(C.hoopY - p.y, hx - p.x) + (Math.random() < 0.5 ? 1.1 : -1.1));
    if (def && dDef < 0.9 && p.rating('handle') > 60 && Math.random() < 0.12 && p.stamina > 20) p.dribbleMove(Math.atan2(wob.y - p.y, wob.x - p.x) + (Math.random() < 0.5 ? 1 : -1));
    if (def && def.state === 'steal' && dDef < 1.3 && p.stamina > 10) p.dribbleMove(Math.atan2(p.y - def.y, p.x - def.x));
  }

  // ---------------------------------------------------------------- offense: off the ball
  function offBallThink(m, p, ts) {
    const side = p.attackSide, dir = side === 1 ? -1 : 1, hx = C.hoopX[side], h = m.ball.holder;
    const tac = GK.TACTICS.offense[ts.offense] || GK.TACTICS.offense.motion;
    let s = spotFor(p.team, p.spotIdx);
    // Brick Wall & ROLL: the screen's over — sprint to the rim, hands up
    if (p.ai.rollT && p.ai.rollT > m.time) { p.ai.goal = { x: hx + dir * 1.2, y: C.hoopY + GK.rand(-0.6, 0.6), sprint: true }; if (h && h.team === p.team && !h.user && GK.dist(h, p) < 9 && Math.random() < 0.1) h.passTo(p, false); return; }
    // transition: run the floor
    const pushing = h && !C.frontcourt(h.x, side);
    // the 3-second clock: get out of the lane
    if (p.keyT > 1.9) { p.ai.goal = { x: hx + dir * 6, y: p.y < C.hoopY ? C.hoopY - 3.5 : C.hoopY + 3.5, sprint: true }; return; }
    // a screen being set by me
    if (ts.screen && ts.screen.by === p) {
      const tgt = ts.screen.for, def = tgt && tgt.team !== p.team ? null : opps(p).find((o) => o.man === tgt);
      if (!tgt || !def || m.time > ts.screen.until || !tgt.hasBall) { ts.screen = null; p.ai.cut = { x: hx + dir * 1.4, y: C.hoopY + GK.rand(-1, 1), until: m.time + 2 }; return; } // roll to the rim
      const off = Math.atan2(def.y - tgt.y, def.x - tgt.x);
      const at = { x: def.x - Math.cos(off) * -0.55 + Math.sin(off) * 0.4, y: def.y - Math.sin(off) * -0.55 - Math.cos(off) * 0.4 };
      const d = Math.hypot(at.x - p.x, at.y - p.y);
      if (d < 0.5) { ts.screen.set = true; p.ai.goal = { x: p.x, y: p.y, stance: true }; if (!ts.screen.called) { ts.screen.called = true; if (Math.random() < 0.6) p.say(GK.pick(['Pick!', 'Screen!', '来い!']), 1); } }
      else p.ai.goal = { x: at.x, y: at.y, sprint: d > 3 };
      return;
    }
    // a cut in progress
    if (p.ai.cut) { if (m.time > p.ai.cut.until || Math.hypot(p.ai.cut.x - p.x, p.ai.cut.y - p.y) < 0.6) p.ai.cut = null; else { p.ai.goal = { x: p.ai.cut.x, y: p.ai.cut.y, sprint: true }; return; } }
    // start a team action now and then: a screen for the handler, a backdoor cut
    if (ts.actT <= 0 && h && C.frontcourt(h.x, side) && !pushing) {
      ts.actT = GK.rand(3, 6) * (1.2 - tac.pace * 0.4);
      const bigs = mates(h).filter((o) => !o.user && (o.d.pos === 'C' || o.d.pos === 'PF' || o.d.pos === 'F' || ps(o, 'pnrBig') || ps(o, 'wall')));
      const screenP = tac.screens + (ps(h, 'general') ? 0.35 : 0) + (bigs.some((o) => ps(o, 'pnrBig') || ps(o, 'wall')) ? 0.25 : 0);
      if (!ts.screen && Math.random() < screenP && bigs.length) { const by = bigs[Math.floor(Math.random() * bigs.length)]; ts.screen = { by, for: h, until: m.time + 4, set: false }; return; }
      const cutter = mates(h).filter((o) => !o.user)[Math.floor(Math.random() * Math.max(1, mates(h).filter((o) => !o.user).length))];
      if (cutter) cutter.ai.cut = { x: hx + dir * GK.rand(0.8, 1.6), y: C.hoopY + GK.rand(-1.2, 1.2), until: m.time + 2.2 };
    }
    // where his playstyle wants him
    const side0 = (p.d.num % 2 ? -1 : 1);
    if (ps(p, 'corner')) s = { x: hx + dir * 0.9, y: side0 > 0 ? C.W - 0.7 : 0.7 };
    else if (ps(p, 'deep')) s = { x: hx + dir * 8.4, y: C.hoopY + side0 * 3.6 };
    else if (ps(p, 'catchShoot')) s = { x: hx + dir * 6.4, y: C.hoopY + side0 * 4.6 };
    else if (ps(p, 'hiPost')) s = { x: hx + dir * 5.4, y: C.hoopY + side0 * 0.9 };
    else if (ps(p, 'energy') || ps(p, 'hustler') || ps(p, 'runner') || ps(p, 'anchor')) s = { x: hx + dir * 1.4, y: C.hoopY + side0 * 2.8 };
    else if ((ps(p, 'offBall') || ps(p, 'phantom')) && (!p.ai.pocketT || p.ai.pocketT < m.time)) { // keep moving: find the emptiest pocket
      p.ai.pocketT = m.time + GK.rand(1.6, 2.8);
      let best = null, bo = -1;
      for (let k = 0; k < 7; k++) { const a = GK.rand(-1.3, 1.3), r = GK.rand(2.5, 6.6), x = hx + dir * Math.cos(a) * r, y = C.hoopY + Math.sin(a) * r * 1.2; const o = A.openness(p, x, y); if (o > bo) { bo = o; best = { x, y }; } }
      p.ai.pocket = best;
    }
    if ((ps(p, 'offBall') || ps(p, 'phantom')) && p.ai.pocket) s = p.ai.pocket;
    // the transition runner fills the lane on a break
    if (ps(p, 'transition') && h && !C.frontcourt(h.x, side)) s = { x: hx + dir * 1.6, y: C.hoopY + side0 * 3.2 };
    // isolation: clear out to the corners/weak side
    if (ts.until.iso && h && h.user) s = { x: hx + dir * GK.rand(0.6, 1), y: h.y < C.hoopY ? C.W - 0.6 : 0.6 };
    // feed the post: bigs post up
    if (tac.inside && (p.d.pos === 'C' || p.d.pos === 'PF')) s = { x: hx + dir * 2.2, y: C.hoopY + (p.y < C.hoopY ? -1.8 : 1.8) };
    // a code from a talk: he posts up on the block
    if (GK.codes.posting(p)) s = { x: hx + dir * 1.9, y: C.hoopY + (p.y < C.hoopY ? -1.4 : 1.4) };
    // drift a little around the spot, sprint if far (transition)
    const far = Math.hypot(s.x - p.x, s.y - p.y);
    let gx = s.x + Math.sin(m.time * 0.6 + p.d.num) * 0.9, gy = s.y + Math.cos(m.time * 0.5 + p.d.num) * 0.9;
    for (const o of mates(p)) { const dx = gx - o.x, dy = gy - o.y, d = Math.hypot(dx, dy); if (d < 2.6 && d > 0.01 && !(ts.screen && (ts.screen.by === p || ts.screen.by === o))) { gx += dx / d * (2.6 - d) * 0.8; gy += dy / d * (2.6 - d) * 0.8; } }
    p.ai.goal = { x: GK.clamp(gx, (C.xMin || 0) + 0.6, C.L - 0.6), y: GK.clamp(gy, 0.6, C.W - 0.6), sprint: far > 5 && (tac.pace > 0.4 || p.brain.hustle > 0.5) };
    // ask for the ball when open (greedy players ask more, quiet ones less)
    if (h && h !== p && A.openness(p) > 2.6 && A.shotValue(p) > 0.85 && Math.random() < 0.06 + p.brain.greed * 0.12 && !p.bubble) p.say(GK.pick(GK.SHOUTS.ball), 1);
  }

  // ---------------------------------------------------------------- defense
  function defenseThink(m, p, ts) {
    const ball = m.ball, h = ball.holder, side = p.defendSide, hx = C.hoopX[side], hy = C.hoopY;
    const tacName = ts.until.defense ? ts.defense2 : ts.defense;
    const tac = GK.TACTICS.defense[tacName] || GK.TACTICS.defense.man;
    const focus = ts.until.focusD ? 0.25 : 0;
    let man = p.man && !p.man.benched ? p.man : null;
    if (!man || man.team === p.team) { A.assign(m); man = p.man; }
    if (!man) return;
    if (GK.sp && GK.sp.has(man, 'misdirect')) { const hb = m.ball.holder || m.ball, hh = C.hoop(p.defendSide); p.ai.goal = { x: GK.lerp(hb.x, hh.x, 0.45), y: GK.lerp(hb.y, hh.y, 0.45), stance: true, face: hb }; return; } // where did he go?!
    // a code from a talk: face-guard someone / foul someone on purpose / help on someone
    const deny = GK.codes.denying(p); if (deny && !deny.benched && deny.team !== p.team) man = p.man = deny;
    const hackT = GK.codes.active('hack').find((c) => c.who.includes(p.id));
    if (hackT && h && h.id === hackT.target && h.team !== p.team) { p.ai.goal = { x: h.x, y: h.y, sprint: true, face: h }; return; }
    // transition: sprint back first if the ball is coming and you're behind the play
    const ballX = h ? h.x : ball.x;
    if (Math.abs(p.x - hx) > Math.abs(ballX - hx) + 1.5) { // the ball is between you and your own basket: get back
      p.ai.goal = { x: GK.lerp(ballX, hx, 0.45), y: GK.lerp(h ? h.y : ball.y, hy, 0.4), sprint: p.brain.hustle > 0.35 || focus > 0 };
      return;
    }
    // the ball handler is in the Zone: the closest free defender comes to double him
    if (h && h.team !== p.team && (h.zoneT > 0 || GK.codes.doubled(h, p.team)) && h !== man && GK.dist(p, h) < 6.5) {
      let dbl = m.players.filter((o) => o.team === p.team && o.man !== h && !o.user && !o.benched).sort((a, c) => GK.dist(a, h) - GK.dist(c, h))[0];
      if (ts.dblId && ts.dblUntil > m.time) dbl = m.players.find((o) => o.id === ts.dblId) || dbl; else if (dbl) { ts.dblId = dbl.id; ts.dblUntil = m.time + 2; }
      if (dbl === p) { const a = Math.atan2(hy - h.y, hx - h.x) + 0.6; p.ai.goal = { x: h.x + Math.cos(a) * 1.1, y: h.y + Math.sin(a) * 1.1, sprint: true, stance: true, face: h }; return; }
    }
    // help: the ball handler is driving and his man is beaten
    if (h && h.team !== p.team && h !== man && C.distHoop(h.x, h.y, side) < 4.6) {
      const hd = opps(p).length && m.players.find((o) => o.team === p.team && o.man === h);
      const beaten = hd && C.distHoop(hd.x, hd.y, side) > C.distHoop(h.x, h.y, side) + 0.4;
      let helper = beaten && m.players.filter((o) => o.team === p.team && o !== hd && !o.user).sort((a, b) => GK.dist(a, h) - GK.dist(b, h))[0];
      if (helper && ts.helpId && ts.helpId !== helper.id && ts.helpUntil > m.time) helper = m.players.find((o) => o.id === ts.helpId) || helper;
      if (helper === p) { ts.helpId = p.id; ts.helpUntil = m.time + 1.2; }
      if (helper === p && p.brain.iq + focus > 0.35) {
        const a = Math.atan2(hy - h.y, hx - h.x);
        p.ai.goal = { x: h.x + Math.cos(a) * 1.1, y: h.y + Math.sin(a) * 1.1, sprint: true, stance: true, face: h };
        if (!p.bubble && Math.random() < 0.3) p.say(GK.pick(GK.SHOUTS.help), 0.9);
        return;
      }
    }
    // the Paint Anchor: planted in the key, he doesn't chase anybody past the free-throw line
    if (ps(p, 'anchor') && !(man === h && C.distHoop(h.x, h.y, side) < 4.8)) {
      const t = h || ball, a = Math.atan2(t.y - hy, t.x - hx), r = Math.min(2.2, C.distHoop(t.x, t.y, side) * 0.5);
      p.ai.goal = { x: hx + Math.cos(a) * r, y: hy + Math.sin(a) * r * 0.8, stance: true, face: t, sprint: Math.hypot(hx - p.x, hy - p.y) > 4 };
      if (h && h.team !== p.team && (h.state === 'shoot' || h.state === 'layup') && C.inKey(h.x, h.y, side) && GK.dist(p, h) < 2.6 && p.z === 0) p.jump(Math.atan2(h.y - p.y, h.x - p.x));
      return;
    }
    if (man === h) {
      // on the ball: stay between him and the basket, hands active
      const dHoop = C.distHoop(h.x, h.y, side);
      let gap = (dHoop > 9 && tac.pressure < 0.7 ? 1.9 : 1.15 - tac.pressure * 0.35 + tac.sag * 0.35) - focus * 0.3;
      if (ps(p, 'lock')) gap = Math.min(gap, 0.7); // glued to his hip from half court
      if (h.rating('three') > 70 && dHoop < 8.5) gap -= 0.2;
      const a = Math.atan2(hy - h.y, hx - h.x);
      const myHoop = C.distHoop(p.x, p.y, side), beat = myHoop > dHoop - 0.2; // he's level with me or past me
      if (dHoop < 5) gap = Math.min(gap, 0.85); // inside the arc: wall up
      const far = Math.hypot(p.x - h.x, p.y - h.y) > gap + 0.8;
      const lead = 0.12 + p.brain.iq * 0.22 + (p.rating('perD') - 50) / 400; // read where he's going, not where he is
      const px = h.x + h.vx * lead, py = h.y + h.vy * lead;
      p.ai.goal = { x: px + Math.cos(a) * gap, y: py + Math.sin(a) * gap, sprint: far || (beat && dHoop < 8), stance: !beat || dHoop > 8, face: h, tol: 0.15 };
      // contest shots: react to the release (pump fakes fool the impatient)
      const dd = GK.dist(p, h);
      // he bursts: burst with him (you trail a step further back, then you're set again)
      if (h.rushT > 0 && dd > 0.8 && p.rushCd <= 0 && p.stamina > 15 && Math.random() < 0.3 + p.brain.iq * 0.45) { p.rush(); return; }
      if ((h.state === 'shoot' || h.state === 'layup') && dd < (chasing(p, 'defender') ? 2.3 : 1.9) && p.z === 0) { p.jump(Math.atan2(h.y - p.y, h.x - p.x)); return; }
      if (h.state === 'gather' && dd < 1.6 && p.z === 0 && Math.random() < (1 - p.brain.iq) * 0.35 + 0.05) { p.jump(Math.atan2(h.y - p.y, h.x - p.x)); return; }
      // poke at the ball
      const stealP = (0.05 + p.brain.aggression * 0.1 + tac.pressure * 0.06 + focus * 0.1) * GK.sk(p.rating('steal')) * (h.dribHold ? 2 : 1) * (h.dashT > 0 ? 1.8 : 1) * (chasing(p, 'defender') ? 1.6 : 1) * (ps(p, 'lock') ? 1.4 : ps(p, 'general') ? 1.2 : ps(p, 'stay') ? 0.3 : 1);
      if (h.dribbling && dd < 1.2 && p.stealCd <= 0 && p.stamina > 8 && Math.random() < stealP) p.steal(Math.atan2(ball.y - p.y, ball.x - p.x));
      return;
    }
    // face-guard: glued to him, in the passing lane, whatever it costs
    if (deny && man === deny && h && h !== man) {
      const mx = GK.lerp(man.x, h.x, 0.18), my = GK.lerp(man.y, h.y, 0.18);
      p.ai.goal = { x: mx, y: my, sprint: GK.dist(p, man) > 1.2, stance: true, face: h, tol: 0.12 };
      return;
    }
    // told to help on someone: sag toward him when he has it or is close to the rim
    const helpOn = GK.codes.helping(p);
    if (helpOn && helpOn !== man && !helpOn.benched && (helpOn === h || C.distHoop(helpOn.x, helpOn.y, side) < 3.5)) {
      p.ai.goal = { x: GK.lerp(man.x, helpOn.x, 0.6), y: GK.lerp(man.y, helpOn.y, 0.6), sprint: true, stance: true, face: helpOn };
      return;
    }
    // off the ball: between your man and the basket, sagging toward the ball (pack = sag more)
    const toBall = h ? GK.dist(man, h) : 6;
    const gap = 1.1 + toBall * (0.08 + tac.sag * 0.12) - tac.pressure * 0.35 - focus * 0.3;
    const a = Math.atan2(hy - man.y, hx - man.x);
    let gx = man.x + Math.cos(a) * gap, gy = man.y + Math.sin(a) * gap;
    if (h) { const k = 0.14 + tac.sag * 0.08, mx = GK.lerp(h.x, hx, 0.55), my = GK.lerp(h.y, hy, 0.55); gx = GK.lerp(gx, mx, k); gy = GK.lerp(gy, my, k); }
    // your man is cutting behind you to the rim: recover to his line (smart defenders read it more often)
    if (man.speed > 3 && C.distHoop(man.x, man.y, side) < C.distHoop(p.x, p.y, side) - 0.3 && Math.random() < 0.35 + p.brain.iq * 0.5) { const a = Math.atan2(hy - man.y, hx - man.x); gx = man.x + Math.cos(a) * 0.9; gy = man.y + Math.sin(a) * 0.9; }
    // the floor general steps into the passing lane before the ball is even thrown
    if (h && ps(p, 'general') && toBall < 8) { gx = GK.lerp(gx, (man.x + h.x) / 2, 0.45); gy = GK.lerp(gy, (man.y + h.y) / 2, 0.45); }
    // deny passes one pass away when pressuring
    if (h && tac.pressure > 0.7 && toBall < 7) { gx = GK.lerp(gx, (man.x + h.x) / 2, 0.35); gy = GK.lerp(gy, (man.y + h.y) / 2, 0.35); }
    // switch on screens
    if (tac.switchAll && ts.screenSwitch) { /* handled at the screen: swap mans */ }
    p.ai.goal = { x: gx, y: gy, sprint: Math.hypot(gx - p.x, gy - p.y) > 2.5 && (p.brain.hustle > 0.4 || focus > 0), stance: Math.hypot(gx - p.x, gy - p.y) < 1.2 && p.brain.hustle > 0.3, face: h || man };
    // a lazy defender walks (it shows — and it gets noticed)
    if (p.brain.hustle < 0.35 && p.stamina < 60) p.ai.goal.sprint = false;
    // switching on a set screen
    const oppTs = A.teamState(man.team);
    if (oppTs.screen && oppTs.screen.set && oppTs.screen.by === man && tac.switchAll) {
      const mateOnBall = m.players.find((o) => o.team === p.team && o.man === oppTs.screen.for);
      if (mateOnBall && Math.random() < 0.5) { mateOnBall.man = man; p.man = oppTs.screen.for; if (!p.bubble) p.say(GK.pick(GK.SHOUTS.switch), 0.9); }
    }
  }

  // ---------------------------------------------------------------- shots in the air & loose balls
  function reboundThink(m, p, f) {
    const side = f.side, hx = C.hoopX[side], hy = C.hoopY, defending = p.team !== f.shooter.team;
    const crash = !defending && (p.d.pos === 'C' || p.d.pos === 'PF' || p.brain.hustle > 0.8 || A.teamState(p.team).until.boards || GK.codes.crash(p) || ps(p, 'energy') || ps(p, 'hustler') || ps(p, 'runner') || ps(p, 'wall')) && !ps(p, 'deep') && !ps(p, 'corner');
    if (defending && p.man) {
      // box out: get between your man and the rim
      const a = Math.atan2(p.man.y - hy, p.man.x - hx), r = Math.min(3.2, C.distHoop(p.man.x, p.man.y, side) - 0.5);
      p.ai.goal = { x: hx + Math.cos(a) * r, y: hy + Math.sin(a) * r, stance: true, face: p.man, sprint: true };
      if (!p.bubble && Math.random() < 0.05) p.say(GK.pick(GK.SHOUTS.box), 0.8);
      return;
    }
    if (crash) { p.ai.goal = { x: hx + (side === 0 ? 1.8 : -1.8), y: hy + (p.y < hy ? -1.2 : 1.2), sprint: true }; return; }
    // guards get back (half court: back to the top of the arc)
    const back = C.half ? hx + (side === 1 ? -7.5 : 7.5) : C.hoopX[1 - side];
    p.ai.goal = { x: GK.lerp(p.x, back, 0.25), y: GK.lerp(p.y, hy, 0.2), sprint: false };
  }
  function looseThink(m, p) {
    const ball = m.ball;
    // estimate where the ball comes down
    const t = ball.z > 0.5 ? (ball.vz + Math.sqrt(Math.max(0, ball.vz * ball.vz + 2 * 9.81 * (ball.z - 1.0)))) / 9.81 : 0.1;
    const lx = ball.x + ball.vx * t * 0.9, ly = ball.y + ball.vy * t * 0.9;
    const chasers = p.team.onCourt.filter((o) => !o.benched && o.state !== 'down').sort((a, b) => Math.hypot(a.x - lx, a.y - ly) - Math.hypot(b.x - lx, b.y - ly));
    const rank = chasers.indexOf(p);
    if (rank <= 2 || Math.hypot(p.x - lx, p.y - ly) < 3.5) {
      p.ai.goal = { x: GK.clamp(lx, 0.3, C.L - 0.3), y: GK.clamp(ly, 0.3, C.W - 0.3), sprint: true, tol: 0.1 };
      if (ball.z > 1.9 && ball.z < p.reach + 0.8 && Math.hypot(ball.x - p.x, ball.y - p.y) < 1.1 && p.z === 0 && ball.vz < 1) p.jump(Math.atan2(ball.y - p.y, ball.x - p.x));
      return;
    }
    p.ai.goal = { x: p.x, y: p.y };
  }

  // ---------------------------------------------------------------- shouts (the court is loud)
  function shouts(m, dt) {
    m.shoutT = (m.shoutT || 0) - dt;
    if (m.shoutT > 0 || m.phase !== 'live') return;
    m.shoutT = GK.rand(1.2, 2.6);
    const h = m.ball.holder;
    if (!h) return;
    const d = m.players.filter((o) => o.team !== h.team && !o.user && !o.bubble);
    if (d.length && C.distHoop(h.x, h.y, h.attackSide) < 7 && Math.random() < 0.25) GK.pick(d).say(GK.pick(GK.SHOUTS.defense), 1);
  }

  // ---------------------------------------------------------------- the user's calls (📣)
  // kind → which teammates react, and how
  A.call = function (kind) {
    const m = M(), u = m.user, t = u.team, ts = A.teamState(t);
    const team = mates(u).filter((o) => !o.benched);
    u.say(({ ball: 'Ball! Here!', screen: 'Screen me!', iso: 'Clear out — iso!', shoot: 'Shoot it!', drive: 'Attack!', defense: 'D UP!', switch: 'Switch!', help: 'Help!', slow: 'Slow down!', push: 'Push it!' })[kind] || kind, 1.4);
    const reply = (p, yes) => { const L = GK.REPLIES[p.d.lines || 'bot'] || GK.REPLIES.bot; setTimeout(() => p.say(GK.pick(yes ? L.yes : L.no), 1.4), 350 + Math.random() * 500); };
    const h = m.ball.holder;
    if (kind === 'ball') {
      if (h && h.team === t && h !== u) { const yes = listens(h, -h.brain.greed * 0.15); reply(h, yes); if (yes) { ts.until.callBall = m.time + 4; ts.callBallFrom = 'user'; } }
      return;
    }
    if (kind === 'shoot' || kind === 'drive') { if (h && h.team === t && h !== u) { const yes = listens(h, 0.1); reply(h, yes); if (yes) ts.until[kind === 'shoot' ? 'shootIt' : 'drive'] = m.time + 3; } return; }
    if (kind === 'screen') {
      const big = team.filter((o) => o.state !== 'down').sort((a, b) => GK.dist(a, u) - GK.dist(b, u))[0];
      if (big) { const yes = listens(big); reply(big, yes); if (yes) ts.screen = { by: big, for: u, until: m.time + 4.5, set: false }; }
      return;
    }
    if (kind === 'iso') { let ok = 0; team.forEach((o) => { if (listens(o)) ok++; }); const spoke = GK.pick(team); if (spoke) reply(spoke, ok >= team.length / 2); if (ok >= team.length / 2) ts.until.iso = m.time + 8; return; }
    if (kind === 'defense') { const yes = team.filter((o) => listens(o, 0.1)).length >= team.length / 2; const spoke = GK.pick(team); if (spoke) reply(spoke, yes); if (yes) ts.until.focusD = m.time + 20; return; }
    if (kind === 'switch') {
      const near = team.sort((a, b) => GK.dist(a, u) - GK.dist(b, u))[0];
      if (near && near.man && u.man) { const yes = listens(near, 0.15); reply(near, yes); if (yes) { const tmp = near.man; near.man = u.man; u.man = tmp; } }
      return;
    }
    if (kind === 'help') { const near = team.sort((a, b) => GK.dist(a, u) - GK.dist(b, u))[0]; if (near) { const yes = listens(near, 0.1); reply(near, yes); if (yes && u.man) { near.helpUntil = m.time + 3; near.man = u.man; } } return; }
    if (kind === 'slow' || kind === 'push') { const cap = team.find((o) => o.d.captain) || team[0]; if (cap) { const yes = listens(cap, 0.05); reply(cap, yes); if (yes) { ts.offense2 = kind === 'slow' ? 'slow' : 'push'; ts.until.offense = m.time + 20; } } }
  };

  // ---------------------------------------------------------------- team talk (A button) — keyword placeholder for the AI layer
  const TALK = [
    [/defen|d up|stop them|guard|lock (in|down)|守/i, (ts, m) => { ts.until.focusD = m.time + 25; ts.defense2 = 'pressure'; ts.until.defense = m.time + 25; }, 'Defense, focus up'],
    [/pass|share|move the ball|ball movement|open man/i, (ts, m) => { ts.offense2 = 'motion'; ts.until.offense = m.time + 25; }, 'Share the ball'],
    [/give me|my ball|iso me|let me|feed me|trust me/i, (ts, m) => { ts.until.feedUser = m.time + 25; }, 'Get the ball to you'],
    [/slow|calm|clock|patient|easy/i, (ts, m) => { ts.offense2 = 'slow'; ts.until.offense = m.time + 25; }, 'Slow it down'],
    [/push|run|fast|break|speed/i, (ts, m) => { ts.offense2 = 'push'; ts.until.offense = m.time + 25; }, 'Push the pace'],
    [/inside|post|paint|big man|tanaka/i, (ts, m) => { ts.offense2 = 'inside'; ts.until.offense = m.time + 25; }, 'Go inside'],
    [/rebound|box|board|crash/i, (ts, m) => { ts.until.boards = m.time + 25; }, 'Crash the boards'],
    [/pack|zone|sag|help/i, (ts, m) => { ts.defense2 = 'pack'; ts.until.defense = m.time + 25; }, 'Pack the paint'],
    [/switch/i, (ts, m) => { ts.defense2 = 'switch'; ts.until.defense = m.time + 25; }, 'Switch everything'],
  ];
  A.TALK_LABELS = TALK.map((r) => r[2]);
  A.applyTalk = (i) => { const m = M(); TALK[i][1](A.teamState(m.user.team), m); };
  A.teamTalk = function (text) {
    const m = M(), u = m.user, ts = A.teamState(u.team);
    const team = mates(u).filter((o) => !o.benched);
    const out = [];
    const insult = /suck|idiot|trash|useless|stupid|garbage|baka|ばか|clown/i.test(text);
    const praise = /good job|nice|great|let'?s go|ganbar|頑張|we got this|believe|proud/i.test(text);
    const rule = TALK.find(([re]) => re.test(text));
    team.forEach((p) => {
      const L = GK.REPLIES[p.d.lines || 'bot'] || GK.REPLIES.bot;
      if (insult) { p.d.mood = GK.clamp((p.d.mood || 0) - 0.2, -1, 1); p.trustDelta = (p.trustDelta || 0) - 0.04; out.push({ p, line: p.brain.temper > 0.6 ? GK.pick(['Say that again.', 'Who do you think you are?', 'Shut up and play.']) : GK.pick(L.no) }); return; }
      if (praise) { p.d.mood = GK.clamp((p.d.mood || 0) + 0.12, -1, 1); }
      if (!rule && !praise) { if (Math.random() < 0.5) out.push({ p, line: GK.pick(['…?', 'What?', 'Huh?', 'Okay…?']) }); return; }
      const yes = listens(p, praise ? 0.1 : 0);
      if (Math.random() < 0.7) out.push({ p, line: GK.pick(yes ? L.yes : L.no) });
      p._talkYes = yes;
    });
    const agree = team.filter((p) => p._talkYes).length;
    if (rule && agree >= Math.ceil(team.length / 2)) rule[1](ts, m);
    return { lines: out, applied: rule && agree >= Math.ceil(team.length / 2) ? rule[2] : null, ignored: rule && agree < Math.ceil(team.length / 2) };
  };

  // ---------------------------------------------------------------- substitutions (coach logic at dead balls)
  // a pump fake: impatient defenders nearby leave their feet
  GK.on('pumpfake', (s) => {
    const m = M(); if (!m) return;
    for (const d of m.players) {
      if (d.team === s.team || d.user && !m.autoplay || d.benched || d.state !== 'free' || d.z > 0) continue;
      const dd = GK.dist(d, s); if (dd > 2.0) continue;
      if (Math.random() < (1 - d.brain.iq) * 0.55 + 0.06 - (d.rating('perD') - 60) / 300) d.jump(Math.atan2(s.y - d.y, s.x - d.x));
    }
  });
  A.autoSubs = function (m) {
    if (m.teamSize === 1) return;
    for (const t of m.teams) {
      for (const p of t.onCourt.slice()) {
        if (p.user) continue;
        const need = p.fouledOut || p.cramp || p.injT > 0 || (p.stamina < 15 && m.clock > 6);
        if (!need) continue;
        const sub = t.bench.filter((b) => !b.fouledOut && !b.cramp && !(b.injT > 0) && b.stamina > 55 && !(b.lateUntil && !b.arrived)).sort((a, b) => (a.d.pos === p.d.pos ? -1 : 0) - (b.d.pos === p.d.pos ? -1 : 0) || b.stamina - a.stamina)[0];
        if (sub) m.substitute(p, sub, p.cramp ? 'cramp' : p.fouledOut ? 'fouled out' : p.injT > 0 ? 'ankle' : 'tired');
      }
    }
    // the coach notices a player who walks around or runs himself into the ground
    const u = m.user;
    if (u && !u.benched && m.teamSize > 1 && u.team.bench.length) {
      const lazy = (m.userIdleT || 0) > 25, gassed = (u.stamina < 4 && u.lowT > 6) || u.cramp, hurt = u.injT > 20;
      if (lazy || gassed || hurt) m.benchUser(lazy ? 'lazy' : hurt ? 'hurt' : 'gassed');
    } else if (u && u.benched && m.userBenchT <= 0) m.unbenchUser();
  };
})(window.GK);
