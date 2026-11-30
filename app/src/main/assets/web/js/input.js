// Gakusei — controls (portrait). Joystick bottom-left (push to the edge = sprint). Buttons bottom-right
// change with the situation: SHOOT/JUMP, DRIBBLE/STEAL/BALL!, RUSH, DEFEND/SCREEN/SHIELD.
//
// SHOOT, the 2K way: hold it and a bar fills — let go inside the green. Hold it past a second and it's a
//   pump fake: you keep the ball up. Then tap SHOOT again to shoot (hold → release), walk to take your
//   two steps (a third is a travel), or tap a teammate's name to hit them right away.
// PASS: tap a teammate's name (bottom of the screen) to pick him — his colour lights up. Now SHOOT passes:
//   the longer you hold, the harder and further it goes (the white tick is "just right"). Too soft and it
//   dies short or gets picked off; a bullet from close range can bounce off weak hands.
// JUMP, STEAL and DRIBBLE are little joysticks: hold to aim a 90° cone, release to act.
'use strict';
(function (GK) {
  const I = (GK.input = { stick: { x: 0, y: 0, mag: 0, id: null }, keys: {}, holdMain: false, holdGuard: false, target: null, mode: 'shot', passHold: false, passT0: 0 });
  const $ = (s) => document.querySelector(s);
  const R = () => GK.render;
  const now = () => performance.now() / 1000;

  I.role = function () {
    const m = GK.match; if (!m) return {};
    const u = m.user, hb = u && u.hasBall;
    const defense = u && m.poss >= 0 && m.poss !== u.team.i && !hb;
    return {
      main: hb ? (I.target && !(u.state === 'gather' && u.held) ? 'PASS' : 'SHOOT') : 'JUMP',
      sec: hb ? 'DRIBBLE' : defense || !m.ball.holder ? 'STEAL' : 'BALL!',
      guard: hb ? 'SHIELD' : defense ? 'DEFEND' : 'SCREEN',
    };
  };
  // the green window, as fractions of the bar (centre, half-width): shooters and open looks get more green
  I.window = function (u) {
    const lay = u.meterTf < 0.6, rt = lay ? u.rating('finish') : C().isThree(u.x, u.y, u.attackSide) ? u.rating('three') : u.rating('mid');
    const pen = GK.match.ref.contestOf(u).pen;
    return { c: 0.86, w: GK.clamp((lay ? 0.12 : 0.085) + (rt - 60) / 900 - pen * 0.12 + 0.05 * u.zoneK, 0.04, 0.17) };
  };
  const C = () => GK.COURT;
  I.releaseQ = function (u) {
    const w = I.window(u), f = u.meterT / u.meterTf, d = f - w.c;
    if (Math.abs(d) <= w.w) return { q: 0.96, label: 'PERFECT' };
    if (Math.abs(d) <= w.w * 2.4) return { q: 0.72, label: d < 0 ? 'SLIGHTLY EARLY' : 'SLIGHTLY LATE' };
    if (d < 0) return { q: f < 0.4 ? 0.05 : 0.3, label: 'EARLY' };
    return { q: 0.18, label: 'LATE' };
  };
  I.power = () => GK.clamp((now() - I.passT0) / 0.5, 0.05, 1); // full power in 0.5 s
  I.idealPower = (u, t) => GK.Ball.idealPower(Math.hypot(t.x - u.x, t.y - u.y));

  // ---------------------------------------------------------------- SHOOT / PASS / JUMP
  const U = () => (GK.match && !GK.match.user.benched && !GK.paused ? GK.match.user : null);
  const stickAng = (u) => { const s = I.stick.mag > 0.2 ? I.stick : I.kb().mag ? I.kb() : null; if (!s) return u.face; const w = R().s2w(s.x, s.y); return Math.atan2(w.y, w.x); };
  const stickDir = () => { const s = I.stick.mag > 0.25 ? I.stick : I.kb().mag ? I.kb() : null; if (!s) return null; const w = R().s2w(s.x, s.y); return Math.atan2(w.y, w.x); };
  // the pass markers: one per teammate, in his colour, fanned out beside SHOOT
  I.mates = () => { const m = GK.match; return m ? m.user.team.onCourt.filter((p) => !p.user && !p.benched).slice(0, 4) : []; };
  I.markerAng = (i) => Math.PI * (1 - i * 0.22) - 0.1; // left → up-left
  function showMarkers(on) {
    const box = $('#passMarkers'); if (!box) return;
    if (!on) { box.classList.remove('on'); box.innerHTML = ''; return; }
    const ms = I.mates(), b = $('#btnMain').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    box.innerHTML = ms.map((p, i) => { const a = I.markerAng(i), x = cx + Math.cos(a) * 92, y = cy + Math.sin(a) * 92; return `<div class="pm" data-i="${i}" style="left:${x}px;top:${y}px;--dot:${p.d.dot || '#fff'}"><b>${i + 1}</b><span>${GK.esc(p.name.split(' ').pop())}</span></div>`; }).join('');
    box.classList.add('on');
  }
  I.slideMain = function (dx, dy) { // finger offset from the SHOOT button
    const u = U(); if (!u || !u.hasBall || I.mainRole !== 'shot' && I.mainRole !== 'pass') return;
    const d = Math.hypot(dx, dy), ms = I.mates();
    let pick = null;
    if (d > 26) { const a = Math.atan2(dy, dx); let best = 0.5; ms.forEach((p, i) => { const e = Math.abs(GK.angDiff(a, I.markerAng(i))); if (e < best) { best = e; pick = p; } }); }
    if (pick) { if (I.target !== pick) { I.target = pick; GK.emit('sfx', 'tick'); } I.mainRole = 'pass'; I.mode = 'pass'; I.passHold = true; }
    else if (I.mainRole === 'pass' && d < 18) { I.mainRole = 'shot'; I.mode = 'shot'; I.target = null; I.passHold = false; }
    document.querySelectorAll('#passMarkers .pm').forEach((el) => el.classList.toggle('sel', !!pick && ms[+el.dataset.i] === pick));
  };
  I.mainDown = function () {
    const u = U(); if (!u) return;
    if (u.hasBall) { I.passT0 = now(); I.target = null; I.passHold = false; showMarkers(true); }
    if (!u.hasBall) { I.mainRole = 'jump'; u.jump(stickDir()); return; } // you fly where the left stick points (centred = straight up)
    // a teammate picked: SHOOT is a pass (hold for power) — unless you pump-faked, then it's your shot again
    if (I.target && !I.target.benched && !(u.state === 'gather' && u.held)) {
      I.mainRole = 'pass'; I.mode = 'pass'; I.passHold = true; I.passT0 = now();
      if (u.state !== 'gather') u.gather();
      return;
    }
    I.mainRole = 'shot'; I.mode = 'shot'; I.holdMain = true;
    if (u.state === 'gather' && u.held) { u.held = false; u.meterT = 0; return; } // from the pump fake: a fresh release
    u.gather();
  };
  I.mainUp = function () {
    showMarkers(false);
    const u = U(); I.holdMain = false; if (!u) { I.passHold = false; return; }
    if (I.mainRole === 'jump') return;
    if (I.mainRole === 'pass') {
      I.passHold = false;
      const t = I.target; if (!t || !u.hasBall) return;
      u.passTo(t, false, I.power()); I.target = null; I.mode = 'shot'; I.mainRole = null;
      return;
    }
    if (u.state === 'gather' && u.hasBall && !u.held) {
      const r = I.releaseQ(u);
      if (u.shoot(r.q)) GK.emit('release', { p: u, label: r.label, q: r.q });
    }
  };
  // tap a teammate's name: pick him as your pass target (tap again to drop it). Pump-faked? It passes now.
  I.tapMate = function (p) {
    const m = GK.match, u = m && m.user; if (!u || u.benched || !p || p.benched) return;
    if (u.hasBall) { u.passTo(p, false, null); I.target = null; } // a tap on a name = a quick pass at the right power
  };

  I.init = function () {
    const zone = $('#stickZone'), base = $('#stickBase'), knob = $('#stickKnob');
    const RAD = 54;
    // ---- floating joystick
    zone.addEventListener('pointerdown', (e) => {
      if (I.stick.id != null) return;
      I.stick.id = e.pointerId; I.stick.ox = e.clientX; I.stick.oy = e.clientY; flick.low = now(); flick.hi = false;
      base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on');
      zone.setPointerCapture(e.pointerId); move(e); e.preventDefault();
    });
    const flick = { low: now(), hi: false, lastT: -9, lastA: 0 };
    const move = (e) => {
      if (e.pointerId !== I.stick.id) return;
      let dx = e.clientX - I.stick.ox, dy = e.clientY - I.stick.oy; const L = Math.hypot(dx, dy);
      if (L > RAD) { dx = dx / L * RAD; dy = dy / L * RAD; }
      I.stick.x = dx / RAD; I.stick.y = dy / RAD; I.stick.mag = Math.min(1, L / RAD);
      // a flick = centre → edge in a blink; two flicks the same way = DASH
      const t = now();
      if (I.stick.mag < 0.35) { flick.low = t; flick.hi = false; }
      else if (I.stick.mag > 0.85 && !flick.hi) {
        flick.hi = true;
        if (t - flick.low < 0.17) { const a = Math.atan2(dy, dx); if (t - flick.lastT < 0.42 && Math.abs(GK.angDiff(a, flick.lastA)) < 0.8) { const u = U(); if (u) u.dash(R().s2wAng(a)); flick.lastT = -9; } else { flick.lastT = t; flick.lastA = a; } }
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      base.classList.toggle('sprint', I.stick.mag > 0.92);
    };
    zone.addEventListener('pointermove', move);
    const end = (e) => { if (e.pointerId !== I.stick.id) return; I.stick = { x: 0, y: 0, mag: 0, id: null }; knob.style.transform = ''; base.classList.remove('on', 'sprint'); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);

    // ---- aiming buttons (hold, drag to aim, release)
    const aimBtn = (el, onDown, onAim, onUp, onSlide) => {
      let id = null, cx = 0, cy = 0, aimed = false;
      el.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; aimed = false; I.aimDragged = false; el.setPointerCapture(e.pointerId); el.classList.add('down'); onDown(); e.preventDefault(); });
      el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - cx, dy = e.clientY - cy; if (onSlide) onSlide(dx, dy); if (Math.hypot(dx, dy) > 10) { aimed = true; I.aimDragged = true; onAim(R().s2wAng(Math.atan2(dy, dx))); } });
      const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('down'); onUp(aimed); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    };
    aimBtn($('#btnMain'), I.mainDown, () => {}, I.mainUp, I.slideMain);
    // SECONDARY: DRIBBLE (hold = dribble in place, release = quick move you can bend) / STEAL (aim + release) / BALL! (call for it)
    aimBtn($('#btnSec'),
      () => { const u = U(); if (!u) return; const role = I.role().sec; I.secRole = role; I.secT0 = now(); if (role === 'DRIBBLE') { u.dribbleHold(true); u.cone = { kind: 'dribble', a: stickAng(u), r: 1.6 }; } else if (role === 'STEAL') u.cone = { kind: 'steal', a: stickAng(u), r: 1.3, grow: true }; else GK.ai.call('ball'); },
      (a) => { const u = U(); if (u && u.cone) u.cone.a = a; },
      (aimed) => { const u = U(); if (!u) return; const a = u.cone ? u.cone.a : null; u.cone = null; const held = now() - (I.secT0 || 0);
        if (I.secRole === 'DRIBBLE') u.dribbleMove(aimed || I.stick.mag > 0.3 ? a : null);
        else if (I.secRole === 'STEAL') { if (held < 0.18 && !aimed) u.steal(null, 0); else u.steal(a, GK.clamp((held - 0.18) / 0.8, 0, 1)); } });
    $('#btnRush').addEventListener('pointerdown', (e) => { e.preventDefault(); const u = U(); if (u) u.rush(); });
    const g = $('#btnGuard');
    g.addEventListener('pointerdown', (e) => { e.preventDefault(); I.holdGuard = true; g.classList.add('down'); g.setPointerCapture(e.pointerId); });
    const gUp = () => { I.holdGuard = false; g.classList.remove('down'); };
    g.addEventListener('pointerup', gUp); g.addEventListener('pointercancel', gUp);

    // ---- keyboard (desktop testing): WASD/arrows are screen directions
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase(); if (I.keys[k]) return; I.keys[k] = true;
      const u = U(); const m = GK.match;
      if (k === 'escape' || k === 'p') { GK.hud && GK.hud.pause(); return; }
      if (!u || !m) return;
      if (k === 'j') I.mainDown();
      if (k === 'k') { const role = I.role().sec; I.secRole = role; if (role === 'DRIBBLE') { u.dribbleHold(true); u.cone = { kind: 'dribble', a: stickAng(u), r: 1.6 }; } else if (role === 'STEAL') u.cone = { kind: 'steal', a: stickAng(u), r: 1.3 }; else GK.ai.call('ball'); }
      if (k === 'l') u.rush();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { const t = now(); if (I.lastKey === k && t - I.lastKeyT < 0.3) { const kb = I.kb(); if (kb.mag) u.dash(R().s2wAng(Math.atan2(kb.y, kb.x))); } I.lastKey = k; I.lastKeyT = t; }
      if (k === ' ') { I.holdGuard = true; e.preventDefault(); }
      if (k === 'q') GK.hud && GK.hud.toggleCalls();
      if (k === 't') GK.hud && GK.hud.talk();
      if (/^[1-4]$/.test(k)) { const t = m.user.team.onCourt.filter((p) => !p.user)[+k - 1]; if (t) I.tapMate(t); }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase(); I.keys[k] = false;
      const u = U(); if (!u) return;
      if (k === 'j') I.mainUp();
      if (k === 'k' && u.cone) { const a = u.cone.a; u.cone = null; if (I.secRole === 'DRIBBLE') u.dribbleMove(a); else if (I.secRole === 'STEAL') u.steal(a); }
      if (k === ' ') I.holdGuard = false;
    });
  };
  I.kb = function () {
    const K = I.keys; let x = 0, y = 0;
    if (K.a || K.arrowleft) x -= 1; if (K.d || K.arrowright) x += 1; if (K.w || K.arrowup) y -= 1; if (K.s || K.arrowdown) y += 1;
    const L = Math.hypot(x, y) || 1; return { x: x / L, y: y / L, mag: x || y ? 1 : 0 };
  };

  // every step: feed the user's intent (unless the AI is driving them). The stick is in screen space;
  // the court is turned (you attack upward), so turn it into court directions.
  I.apply = function (m, dt) {
    const u = m.user; if (!u || u.benched || m.autoplay) return;
    const kb = I.kb();
    let sx = I.stick.x, sy = I.stick.y, mag = I.stick.mag, sprint = mag > 0.92;
    if (kb.mag) { sx = kb.x; sy = kb.y; mag = I.keys.shift ? 1 : 0.8; sprint = !!I.keys.shift; }
    if (I.passHold && u.hasBall) { mag = 0; sprint = false; } // you plant your feet to throw it
    const w = R().s2w(sx, sy);
    u.in.mx = w.x; u.in.my = w.y; u.in.mag = mag; u.in.sprint = sprint;
    u.in.stance = (I.holdGuard || u.autoStanceT > 0) && m.phase === 'live';
    u.faceTarget = !u.onOffense && u.man ? u.man : null;
    if (u.cone && mag > 0.3 && !I.aimDragged) u.cone.a = Math.atan2(w.y, w.x);
    if (u.cone && u.cone.grow) u.cone.r = 1.3 * (1 + 0.55 * GK.clamp((now() - (I.secT0 || 0) - 0.18) / 0.8, 0, 1)) * (u.rushT > 0 ? 1.55 : 1);
    if (I.target && (I.target.benched || I.target.team !== u.team)) I.target = null;
    if (!u.hasBall && I.mode === 'pass') { I.mode = 'shot'; I.passHold = false; }
  };
})(window.GK);
