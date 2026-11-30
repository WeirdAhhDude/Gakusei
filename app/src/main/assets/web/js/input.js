// Gakusei — controls. Joystick bottom-left (push to the edge = sprint). Buttons on the right change with
// the situation: SHOOT/JUMP, DRIBBLE/STEAL/BALL!, RUSH, DEFEND/SCREEN. JUMP, STEAL and DRIBBLE are little
// joysticks: hold to aim a 90° cone on the court, release to act. Hold SHOOT and tap a teammate to pass.
'use strict';
(function (GK) {
  const I = (GK.input = { stick: { x: 0, y: 0, mag: 0, id: null }, keys: {}, holdMain: false, holdSec: false, holdGuard: false });
  const $ = (s) => document.querySelector(s);

  I.role = function () {
    const m = GK.match; if (!m) return {};
    const u = m.user, hb = u && u.hasBall;
    const defense = u && m.poss >= 0 && m.poss !== u.team.i && !hb;
    return {
      main: hb ? 'SHOOT' : 'JUMP',
      sec: hb ? 'DRIBBLE' : defense || !m.ball.holder ? 'STEAL' : 'BALL!',
      guard: hb ? 'SHIELD' : defense ? 'DEFEND' : 'SCREEN',
    };
  };

  I.init = function () {
    const zone = $('#stickZone'), base = $('#stickBase'), knob = $('#stickKnob');
    const R = 58;
    // ---- floating joystick
    zone.addEventListener('pointerdown', (e) => {
      if (I.stick.id != null) return;
      I.stick.id = e.pointerId; I.stick.ox = e.clientX; I.stick.oy = e.clientY;
      base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on');
      zone.setPointerCapture(e.pointerId); move(e); e.preventDefault();
    });
    const move = (e) => {
      if (e.pointerId !== I.stick.id) return;
      let dx = e.clientX - I.stick.ox, dy = e.clientY - I.stick.oy; const L = Math.hypot(dx, dy);
      if (L > R) { dx = dx / L * R; dy = dy / L * R; }
      I.stick.x = dx / R; I.stick.y = dy / R; I.stick.mag = Math.min(1, L / R);
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      base.classList.toggle('sprint', I.stick.mag > 0.92);
    };
    zone.addEventListener('pointermove', move);
    const end = (e) => { if (e.pointerId !== I.stick.id) return; I.stick = { x: 0, y: 0, mag: 0, id: null }; knob.style.transform = ''; base.classList.remove('on', 'sprint'); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);

    // ---- aiming buttons (hold, drag to aim, release)
    const aimBtn = (el, onDown, onAim, onUp) => {
      let id = null, cx = 0, cy = 0, aimed = false;
      el.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; aimed = false; I.aimDragged = false; el.setPointerCapture(e.pointerId); el.classList.add('down'); onDown(); e.preventDefault(); });
      el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - cx, dy = e.clientY - cy; if (Math.hypot(dx, dy) > 10) { aimed = true; I.aimDragged = true; onAim(Math.atan2(dy, dx)); } });
      const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('down'); onUp(aimed); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    };
    const U = () => (GK.match && !GK.match.user.benched ? GK.match.user : null);
    const stickAng = (u) => (I.stick.mag > 0.2 || I.kbMag() > 0.2 ? Math.atan2(I.stick.y || I.kb().y, I.stick.x || I.kb().x) : u.face);
    // MAIN: SHOOT (hold = gathered, release = shoot) / JUMP (aim + release)
    aimBtn($('#btnMain'),
      () => { const u = U(); if (!u) return; I.mainRole = u.hasBall ? 'shoot' : 'jump'; if (I.mainRole === 'shoot') { I.holdMain = true; u.gather(); } else u.cone = { kind: 'jump', a: stickAng(u), r: 0.9 }; },
      (a) => { const u = U(); if (u && u.cone && I.mainRole === 'jump') u.cone.a = a; },
      () => { const u = U(); I.holdMain = false; if (!u) return; if (I.mainRole === 'shoot') { if (u.state === 'gather' && u.hasBall) u.shoot(GK.render.meterQ(u.meterT)); } else { const a = u.cone ? u.cone.a : u.face; u.cone = null; u.jump(a); } });
    // SECONDARY: DRIBBLE (hold = dribble in place, release = quick move + can't be stolen for a moment) / STEAL (aim + release) / BALL! (call for it)
    aimBtn($('#btnSec'),
      () => { const u = U(); if (!u) return; const role = I.role().sec; I.secRole = role; if (role === 'DRIBBLE') { u.dribbleHold(true); u.cone = { kind: 'dribble', a: stickAng(u), r: 1.6 }; } else if (role === 'STEAL') u.cone = { kind: 'steal', a: stickAng(u), r: 1.3 }; else GK.ai.call('ball'); },
      (a) => { const u = U(); if (u && u.cone) u.cone.a = a; },
      (aimed) => { const u = U(); if (!u) return; const a = u.cone ? u.cone.a : null; u.cone = null; if (I.secRole === 'DRIBBLE') u.dribbleMove(aimed ? a : null); else if (I.secRole === 'STEAL') u.steal(a); });
    // RUSH
    $('#btnRush').addEventListener('pointerdown', (e) => { e.preventDefault(); const u = U(); if (u) u.rush(); });
    // DEFEND / SCREEN / SHIELD (hold)
    const g = $('#btnGuard');
    g.addEventListener('pointerdown', (e) => { e.preventDefault(); I.holdGuard = true; g.classList.add('down'); g.setPointerCapture(e.pointerId); });
    const gUp = () => { I.holdGuard = false; g.classList.remove('down'); };
    g.addEventListener('pointerup', gUp); g.addEventListener('pointercancel', gUp);

    // ---- tap a teammate (on the court or a number chip) to pass — while holding SHOOT
    $('#world').addEventListener('pointerdown', (e) => {
      const m = GK.match; if (!m) return;
      const w = GK.render.unproj(m, e.clientX, e.clientY);
      let best = null, bd = 1.3;
      for (const p of m.user.team.onCourt) { if (p.user) continue; const d = Math.hypot(p.x - w.x, (p.y - 0.95) - w.y); if (d < bd) { bd = d; best = p; } }
      if (best) I.passTo(best);
    });
    I.passTo = function (p) {
      const m = GK.match, u = m && m.user; if (!u || !u.hasBall) return;
      if (!(I.holdMain || GK.settings.easyPass || u.state === 'gather')) { GK.emit('toast', 'Hold SHOOT, then tap a teammate to pass'); return; }
      if (u.state !== 'gather' && GK.settings.easyPass) u.gather();
      u.passTo(p, GK.ai.laneRisk(u, p) > 0.5);
    };

    // ---- keyboard (desktop testing)
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase(); if (I.keys[k]) return; I.keys[k] = true;
      const u = U(); const m = GK.match;
      if (k === 'escape' || k === 'p') { GK.hud && GK.hud.pause(); return; }
      if (!u || !m || GK.paused) return;
      if (k === 'j') { if (u.hasBall) { I.holdMain = true; u.gather(); } else u.cone = { kind: 'jump', a: stickAng(u), r: 0.9 }; }
      if (k === 'k') { const role = I.role().sec; I.secRole = role; if (role === 'DRIBBLE') { u.dribbleHold(true); u.cone = { kind: 'dribble', a: stickAng(u), r: 1.6 }; } else if (role === 'STEAL') u.cone = { kind: 'steal', a: stickAng(u), r: 1.3 }; else GK.ai.call('ball'); }
      if (k === 'l') u.rush();
      if (k === ' ') { I.holdGuard = true; e.preventDefault(); }
      if (k === 'q') GK.hud && GK.hud.toggleCalls();
      if (k === 't') GK.hud && GK.hud.talk();
      if (/^[1-4]$/.test(k)) { const t = m.user.team.onCourt.filter((p) => !p.user)[+k - 1]; if (t) I.passTo(t); }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase(); I.keys[k] = false;
      const u = U(); if (!u) return;
      if (k === 'j') { if (I.holdMain) { I.holdMain = false; if (u.state === 'gather' && u.hasBall) u.shoot(GK.render.meterQ(u.meterT)); } else if (u.cone && u.cone.kind === 'jump') { const a = u.cone.a; u.cone = null; u.jump(a); } }
      if (k === 'k' && u.cone) { const a = u.cone.a; u.cone = null; if (I.secRole === 'DRIBBLE') u.dribbleMove(a); else if (I.secRole === 'STEAL') u.steal(a); }
      if (k === ' ') I.holdGuard = false;
    });
  };
  I.kb = function () {
    const K = I.keys; let x = 0, y = 0;
    if (K.a || K.arrowleft) x -= 1; if (K.d || K.arrowright) x += 1; if (K.w || K.arrowup) y -= 1; if (K.s || K.arrowdown) y += 1;
    const L = Math.hypot(x, y) || 1; return { x: x / L, y: y / L, mag: x || y ? 1 : 0 };
  };
  I.kbMag = () => I.kb().mag;

  // every step: feed the user's intent (unless the AI is driving them)
  I.apply = function (m, dt) {
    const u = m.user; if (!u || u.benched || m.autoplay) return;
    const kb = I.kb();
    let x = I.stick.x, y = I.stick.y, mag = I.stick.mag, sprint = mag > 0.92;
    if (kb.mag) { x = kb.x; y = kb.y; mag = I.keys.shift ? 1 : 0.8; sprint = !!I.keys.shift; }
    u.in.mx = x; u.in.my = y; u.in.mag = mag; u.in.sprint = sprint;
    u.in.stance = I.holdGuard && m.phase === 'live';
    u.faceTarget = !u.onOffense && u.man ? u.man : null;
    // aiming cones follow the stick if you didn't drag the button
    if (u.cone && mag > 0.3 && !I.aimDragged) u.cone.a = Math.atan2(y, x);
  };
})(window.GK);
