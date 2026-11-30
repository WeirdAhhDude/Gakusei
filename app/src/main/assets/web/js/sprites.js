// Gakusei — pixel characters on a cheap paper-doll rig (high-school players).
// A character is ONE line of data: skin, hair colour + style, eye colour (+ an optional headband). Heads and jerseys are tiny
// cached pixel images; legs, arms, hands and the tail are drawn live as pixel lines, so every pose
// (dribble sway, shooting arms, a defensive spread, a stagger) is just a few numbers — no animation
// frames to draw for each new character.
'use strict';
(function (GK) {
  const S = (GK.sprites = {});
  const cache = new Map();
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  S.mk = mk;
  S.CW = 56; S.CH = 66; S.FX = 28; S.FY = 60; // composite canvas & where the feet are

  // ---------------------------------------------------------------- pixel helpers
  const px = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), w, h); };
  function pline(x, x0, y0, x1, y1, w, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    x.fillStyle = col;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = Math.floor(w / 2);
    let err = dx + dy;
    for (let i = 0; i < 120; i++) {
      x.fillRect(x0 - o, y0 - o, w, w);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  S.pline = pline;
  // a filled shape given as rows [y, x0, x1], with a 1px dark outline
  function blob(x, rows, col, out) {
    if (out) { x.fillStyle = out; for (const [y, a, b] of rows) { x.fillRect(a - 1, y, b - a + 3, 1); x.fillRect(a, y - 1, b - a + 1, 3); } }
    x.fillStyle = col; for (const [y, a, b] of rows) x.fillRect(a, y, b - a + 1, 1);
  }
  const sh = (c, f) => GK.shade(c, f);

  // tiny 3x5 digits for jersey numbers
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  function digits(x, n, cx, top, col) {
    const s = String(n), w = s.length * 4 - 1, x0 = Math.round(cx - w / 2);
    x.fillStyle = col;
    [...s].forEach((d, i) => { const m = DIG[+d]; for (let k = 0; k < 15; k++) if (m[k] === '1') x.fillRect(x0 + i * 4 + (k % 3), top + Math.floor(k / 3), 1, 1); });
  }

  // ---------------------------------------------------------------- the head (cached per look & view)
  // canvas 19×22, head box x 5..13, y 11..20, neck at (9, 21). Views: front, back, side (facing left).
  // look: skin, hair, hairStyle (short | spiky | neat | buzz | long | bowl | mohawk | bun), eye, band (headband)
  const HW = 19, HH = 22;
  S.HAIR = ['short', 'spiky', 'neat', 'buzz', 'long', 'bowl', 'mohawk', 'bun'];
  function head(L, view) {
    const key = 'h|' + L.key + '|' + view;
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(HW, HH);
    const skin = L.skin, skD = sh(skin, 0.82), skO = sh(skin, 0.5);
    const hair = L.hair, hL = sh(hair, 1.35), hD = sh(hair, 0.68), hO = sh(hair, 0.45), eye = L.eye || '#2a1c14';
    const st = L.hairStyle || 'short', side = view === 'side', back = view === 'back';
    const T = 11;
    const face = [[T, 6, 12], [T + 1, 5, 13], [T + 2, 5, 13], [T + 3, 5, 13], [T + 4, 5, 13], [T + 5, 5, 13], [T + 6, 5, 13], [T + 7, 5, 13], [T + 8, 6, 12], [T + 9, 7, 11]];
    blob(x, face, skin, skO);
    px(x, 12, T + 2, 1, 6, skD); px(x, 7, T + 9, 4, 1, skD); // shading
    const H = (rows) => blob(x, rows, hair, hO);
    let top = T - 1;
    if (back) {
      if (st === 'mohawk') { H([[T - 3, 8, 10], [T - 2, 8, 10], [T - 1, 8, 10], [T, 8, 10], [T + 1, 8, 10], [T + 2, 8, 10], [T + 3, 8, 10], [T + 4, 8, 10], [T + 5, 8, 10]]); top = T - 3; }
      else if (st === 'buzz') { px(x, 6, T, 7, 1, hD); px(x, 5, T + 1, 9, 5, hD); px(x, 6, T + 1, 7, 1, hair); }
      else {
        const low = st === 'long' ? T + 10 : st === 'bowl' ? T + 6 : T + 6;
        const rows = [[T - 1, 6, 12]]; for (let y = T; y <= low; y++) rows.push([y, y > T + 8 ? 6 : 5, y > T + 8 ? 12 : 13]);
        H(rows);
        px(x, 7, T, 4, 1, hL);
        if (st === 'spiky') { H([[T - 3, 6, 6], [T - 3, 9, 9], [T - 3, 12, 12], [T - 2, 6, 12]]); top = T - 3; }
        if (st === 'bun') { H([[T - 3, 8, 10], [T - 2, 8, 10]]); top = T - 3; }
        if (st === 'neat') px(x, 9, T - 1, 1, 3, hD);
      }
      if (L.band) { px(x, 5, T + 1, 9, 1, L.band); px(x, 5, T + 2, 9, 1, sh(L.band, 0.72)); px(x, 9, T + 3, 1, 3, L.band); px(x, 10, T + 3, 1, 2, sh(L.band, 0.72)); }
      c._top = top; cache.set(key, c); return c;
    }
    if (side) {
      // facing left: nose, one eye, an ear; the hair sits back
      px(x, 4, T + 5, 1, 2, skin); px(x, 4, T + 7, 1, 1, skO); px(x, 3, T + 5, 1, 2, skO);
      px(x, 6, T + 4, 1, 2, '#1a1418'); px(x, 6, T + 5, 1, 1, eye);
      px(x, 5, T + 8, 2, 1, sh(skin, 0.62));
      px(x, 10, T + 4, 2, 2, skD); px(x, 10, T + 4, 1, 1, skO);
      if (st === 'mohawk') { H([[T - 3, 8, 11], [T - 2, 7, 11], [T - 1, 7, 12], [T, 8, 13]]); top = T - 3; }
      else if (st === 'buzz') { px(x, 6, T, 7, 1, hD); px(x, 7, T + 1, 7, 2, hD); px(x, 11, T + 3, 3, 3, hD); }
      else {
        const low = st === 'long' ? T + 10 : st === 'bowl' ? T + 6 : T + 6;
        const rows = [[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, st === 'bowl' ? 5 : 7, 13]];
        for (let y = T + 3; y <= low; y++) rows.push([y, st === 'bowl' && y < T + 4 ? 5 : 11, 13]);
        H(rows); px(x, 7, T, 4, 1, hL);
        if (st === 'spiky') { H([[T - 3, 8, 8], [T - 3, 11, 11], [T - 2, 7, 13], [T + 1, 4, 5]]); top = T - 3; }
        if (st === 'bun') { H([[T - 2, 11, 13], [T - 1, 12, 14]]); top = T - 2; }
        if (st !== 'bowl') px(x, 5, T + 2, 2, 1, hair); // fringe
      }
      if (L.band) { px(x, 5, T + 1, 9, 1, L.band); px(x, 13, T + 2, 2, 3, L.band); }
      c._top = top; cache.set(key, c); return c;
    }
    // ---- front
    px(x, 4, T + 4, 1, 2, skD); px(x, 14, T + 4, 1, 2, skD);                 // ears
    px(x, 7, T + 4, 1, 2, '#1a1418'); px(x, 11, T + 4, 1, 2, '#1a1418');   // eyes (iris in the eye colour)
    px(x, 7, T + 5, 1, 1, eye); px(x, 11, T + 5, 1, 1, eye);
    px(x, 9, T + 6, 1, 1, skD);                                              // nose
    px(x, 8, T + 8, 3, 1, sh(skin, 0.62));                                   // mouth
    const brows = () => { px(x, 6, T + 3, 2, 1, hD); px(x, 11, T + 3, 2, 1, hD); };
    switch (st) {
      case 'buzz': px(x, 6, T, 7, 1, hD); px(x, 5, T + 1, 9, 1, hD); px(x, 5, T + 2, 1, 1, hD); px(x, 13, T + 2, 1, 1, hD); brows(); break;
      case 'mohawk': H([[T - 3, 8, 10], [T - 2, 8, 10], [T - 1, 8, 10], [T, 8, 10], [T + 1, 8, 10]]); px(x, 5, T + 1, 1, 2, hD); px(x, 13, T + 1, 1, 2, hD); brows(); top = T - 3; break;
      case 'bowl': H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 13], [T + 3, 5, 13]]); px(x, 7, T, 4, 1, hL); break;
      case 'neat': H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 10], [T + 3, 5, 5], [T + 3, 13, 13]]); px(x, 10, T - 1, 1, 2, hD); px(x, 6, T, 3, 1, hL); px(x, 11, T + 3, 2, 1, hD); break;
      case 'long': H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 4, 14], [T + 2, 4, 8], [T + 2, 11, 14]]); for (let y = T + 3; y <= T + 9; y++) { px(x, 4, y, 2, 1, hair); px(x, 13, y, 2, 1, hair); } px(x, 3, T + 3, 1, 7, hO); px(x, 15, T + 3, 1, 7, hO); px(x, 7, T, 4, 1, hL); brows(); break;
      case 'spiky': H([[T - 3, 6, 6], [T - 3, 9, 9], [T - 3, 12, 12], [T - 2, 6, 12], [T - 1, 5, 13], [T, 5, 13], [T + 1, 5, 13]]); px(x, 5, T + 2, 1, 2, hair); px(x, 7, T + 2, 1, 1, hair); px(x, 10, T + 2, 1, 1, hair); px(x, 13, T + 2, 1, 2, hair); px(x, 7, T - 1, 3, 1, hL); top = T - 3; brows(); break;
      case 'bun': H([[T - 3, 8, 10], [T - 2, 8, 10], [T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 7], [T + 2, 12, 13]]); px(x, 7, T, 4, 1, hL); top = T - 3; brows(); break;
      default: H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 8], [T + 2, 11, 13], [T + 3, 5, 5], [T + 3, 13, 13]]); px(x, 7, T - 1, 3, 1, hL); brows();
    }
    if (L.band) { px(x, 5, T + 1, 9, 1, L.band); px(x, 5, T + 2, 9, 1, sh(L.band, 0.72)); }
    c._top = top; cache.set(key, c); return c;
  }

  // ---------------------------------------------------------------- the jersey (cached per team look & view)
  function torso(L, view, h) {
    const key = 't|' + [L.jersey, L.trim, L.num, L.n, L.skin, view, h].join('|');
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(16, h + 2);
    const jer = L.jersey, jo = sh(jer, 0.5), jd = sh(jer, 0.8), trim = L.trim, fur = L.skin;
    if (view === 'side') {
      blob(x, Array.from({ length: h }, (_, i) => [i + 1, 5, 10]), jer, jo);
      px(x, 9, 2, 2, h - 1, jd); px(x, 5, 1, 2, 1, fur); px(x, 5, 2, 1, 2, trim);
      cache.set(key, c); return c;
    }
    const rows = [[1, 3, 5], [1, 10, 12]]; for (let i = 2; i <= h; i++) rows.push([i, 2, 13]);
    blob(x, rows, jer, jo);
    px(x, 10, 2, 3, h - 1, jd); // shaded side
    if (view === 'front') {
      px(x, 6, 1, 4, 2, fur); px(x, 7, 3, 2, 1, fur);          // the V of the neckline (fur)
      px(x, 5, 1, 1, 2, trim); px(x, 10, 1, 1, 2, trim); px(x, 6, 3, 1, 1, trim); px(x, 9, 3, 1, 1, trim); px(x, 7, 4, 2, 1, trim);
      px(x, 2, 2, 1, 3, trim); px(x, 13, 2, 1, 3, trim);        // armholes
      digits(x, L.n, 8, 5, L.num);
    } else {
      px(x, 6, 1, 4, 1, fur); px(x, 5, 1, 1, 1, trim); px(x, 10, 1, 1, 1, trim);
      px(x, 2, 2, 1, 3, trim); px(x, 13, 2, 1, 3, trim);
      digits(x, L.n, 8, 3, L.num);
    }
    cache.set(key, c); return c;
  }

  // ---------------------------------------------------------------- the composite: one player, one pose, this frame
  // st = { view: front|back|side (side faces left; the caller mirrors), pose, t, phase, stride 0..1,
  //        aim (screen angle, for reach/pass), bounce 0..1 (dribble), shake }
  // returns { hx, hy } (the ball hand, relative to the feet) and ballBehind (draw the held ball first)
  S.compose = function (cv, L, st) {
    const x = cv.getContext('2d'); x.clearRect(0, 0, S.CW, S.CH);
    const view = st.view, side = view === 'side', back = view === 'back', pose = st.pose, t = st.t || 0;
    const fur = L.skin, fur2 = sh(L.skin, 1.04), furD = sh(L.skin, 0.8);
    const tall = GK.clamp(Math.round((L.h - 182) / 5), -2, 4);
    const legLen = 9 + Math.ceil(tall / 2), torsoH = 9 + Math.floor(tall / 2);
    const cx = S.FX, FY = S.FY;
    const run = pose === 'run' || pose === 'dribble';
    const stride = run ? st.stride : 0;
    const ph = st.phase || 0, s1 = Math.sin(ph), c1 = Math.cos(ph);
    const crouch = pose === 'defend' ? 2 : pose === 'screen' || pose === 'hold' || pose === 'feint' ? 1 : pose === 'stagger' ? 1 : 0;
    const bob = run ? Math.round(Math.abs(s1) * 1.2 * stride) : 0;
    const air = pose === 'jump' || pose === 'shoot';
    const hipY = FY - legLen + crouch - (air ? 1 : 0) - bob;
    const shortsTop = hipY - 4, torsoTop = shortsTop - torsoH + 1, headNeck = torsoTop + 1;
    const shake = st.shake || 0;
    const res = { hx: 0, hy: 0, ballBehind: back, top: 0 };

    // ---- feet
    let lf, rf; // foot points
    if (side) {
      const sx = run ? s1 * 4 * stride : pose === 'defend' ? 3 : 0;
      lf = { x: cx - sx, y: FY - (run && c1 > 0 ? Math.round(c1 * 2 * stride) : 0) };
      rf = { x: cx + sx, y: FY - (run && c1 < 0 ? Math.round(-c1 * 2 * stride) : 0) };
      if (air) { lf = { x: cx - 1, y: FY - 2 }; rf = { x: cx + 2, y: FY - 1 }; }
    } else {
      const spread = pose === 'defend' ? 5 : pose === 'screen' ? 4 : 2;
      lf = { x: cx - spread, y: FY - (run ? Math.max(0, Math.round(s1 * 2.4 * stride)) : 0) };
      rf = { x: cx + spread, y: FY - (run ? Math.max(0, Math.round(-s1 * 2.4 * stride)) : 0) };
      if (air) { lf = { x: cx - 2, y: FY - 2 }; rf = { x: cx + 2, y: FY - 1 }; }
      if (pose === 'stagger') { lf.x -= 1; rf.x += 2; rf.y -= 1; }
    }
    const shoe = L.shoe || '#22222a', sock = L.sock || '#f4f4f0';
    const leg = (hx0, f, near) => {
      pline(x, hx0, hipY + 1, f.x, f.y - 3, 3, near ? fur : furD);
      px(x, f.x - 1, f.y - 3, 3, 1, sock);
      px(x, f.x - 2 + (side ? -1 : 0), f.y - 2, 4 + (side ? 1 : 0), 2, near ? shoe : sh(shoe, 0.8)); px(x, f.x - 2 + (side ? -1 : 0), f.y - 1, 4 + (side ? 1 : 0), 1, sh(shoe, 1.5));
    };

    // ---- arms: hand targets relative to the shoulders, by pose (this is the whole "animation system")
    const shL = { x: cx - (side ? 0 : 5), y: torsoTop + 2 }, shR = { x: cx + (side ? 0 : 5), y: torsoTop + 2 };
    const aim = st.aim || 0, ax = Math.cos(aim), ay = Math.sin(aim);
    const bnc = st.bounce || 0;
    let hl, hr; // hand offsets
    const sway = Math.sin(t * 2.2) * 0.6;
    switch (pose) {
      case 'run': { const a = c1 * 3 * stride; hl = side ? { x: -a, y: 7 } : { x: -1, y: 7 - a * 0.6 }; hr = side ? { x: a, y: 7 } : { x: 1, y: 7 + a * 0.6 }; break; }
      case 'dribble': { // the ball hand pumps with the bounce; the other arm shields
        const drop = Math.round(4 + bnc * 4), L2 = st.dribL;
        if (side) { hl = { x: L2 ? -4 : -2, y: drop }; hr = { x: 2, y: 4 }; } else if (L2) { hl = { x: -2, y: drop }; hr = { x: 3, y: 4 }; } else { hl = { x: -3, y: 4 }; hr = { x: 2, y: drop }; }
        break;
      }
      case 'hold': hl = { x: 3, y: 5 }; hr = { x: -3, y: 5 }; if (side) { hl = { x: -3, y: 5 }; hr = { x: -3, y: 5 }; } break;
      case 'feint': hl = { x: 3, y: -1 }; hr = { x: -3, y: -1 }; if (side) { hl = { x: -2, y: -2 }; hr = { x: -2, y: -2 }; } break;
      case 'pass': hl = { x: 3 + ax * 4, y: 3 + ay * 4 }; hr = { x: -3 + ax * 4, y: 3 + ay * 4 }; if (side) { hl = { x: -6, y: 3 }; hr = { x: -6, y: 3 }; } break;
      case 'shoot': hl = { x: 4, y: -15 }; hr = { x: -4, y: -15 }; if (side) { hl = { x: -2, y: -15 }; hr = { x: -1, y: -14 }; } break;
      case 'jump': hl = { x: -3, y: -16 }; hr = { x: 3, y: -16 }; if (side) { hl = { x: -2, y: -16 }; hr = { x: 0, y: -15 }; } break;
      case 'defend': { const w = Math.sin(t * 11) * 1.2; hl = { x: -5, y: -1 + w }; hr = { x: 5, y: -1 - w }; if (side) { hl = { x: -6, y: 0 + w }; hr = { x: -4, y: -2 - w }; } break; }
      case 'screen': hl = { x: 4, y: 4 }; hr = { x: -4, y: 4 }; if (side) { hl = { x: -2, y: 4 }; hr = { x: -2, y: 4 }; } break;
      case 'reach': hl = { x: side ? -2 : -1, y: 7 }; hr = { x: ax * 9, y: 3 + ay * 5 }; if (side) hr = { x: -9, y: 3 }; break;
      case 'celebrate': { const pump = Math.abs(Math.sin(t * 9)) * 2; hl = { x: -1, y: 7 }; hr = { x: 1, y: -15 + pump }; break; }
      case 'stagger': hl = { x: -5 + Math.sin(t * 26) * 2, y: Math.cos(t * 21) * 3 }; hr = { x: 5 + Math.cos(t * 24) * 2, y: -1 + Math.sin(t * 19) * 3 }; break;
      default: hl = { x: -1, y: 8 + sway }; hr = { x: 1, y: 8 - sway };
    }
    const hand = (sh0, h0, near) => {
      const hx = sh0.x + h0.x, hy = sh0.y + h0.y;
      pline(x, sh0.x, sh0.y, hx, hy, 2, near ? fur : furD);
      px(x, hx - 1, hy - 1, 2, 2, near ? fur2 : sh(fur2, 0.85));
      return { x: hx, y: hy };
    };

    // ---- paint order
    const hd = head(L, back ? 'back' : side ? 'side' : 'front');
    const tor = torso(L, back ? 'back' : side ? 'side' : 'front', torsoH);
    // far arm (behind the body) for side views; both arms behind for back views when they're low
    const armsUp = pose === 'shoot' || pose === 'jump' || pose === 'defend' || pose === 'celebrate' || pose === 'stagger' || pose === 'reach';
    let ballHand = null;
    if (side) hand(shR, hr, false);
    if (back && !armsUp) { const a = hand(shL, hl, true), b = hand(shR, hr, true); ballHand = pose === 'dribble' ? (st.dribL ? a : b) : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    // legs and shorts
    if (side) { leg(cx + 1, rf, false); leg(cx, lf, true); }
    else { leg(cx - 2, lf, true); leg(cx + 2, rf, true); }
    const sw = side ? 6 : 10, sx0 = cx - (side ? 3 : 5);
    px(x, sx0 - 1, shortsTop, sw + 2, 5, sh(L.shorts, 0.5));
    px(x, sx0, shortsTop, sw, 5, L.shorts); px(x, sx0, shortsTop + 4, sw, 1, sh(L.shorts, 0.82));
    if (!side) { px(x, sx0, shortsTop + 1, 1, 4, L.trim); px(x, sx0 + sw - 1, shortsTop + 1, 1, 4, L.trim); px(x, cx, shortsTop + 3, 1, 2, sh(L.shorts, 0.6)); }
    // torso + head
    x.drawImage(tor, cx - 8, torsoTop - 1);
    const hy0 = headNeck - HH + 1;
    x.drawImage(hd, cx - 9, hy0 + (pose === 'stagger' ? Math.round(Math.sin(t * 30)) : 0));
    res.top = hy0 + (hd._top || 7) - 1 - FY; // head top, relative to the feet
    // near/front arms
    if (side) { const a = hand(shL, hl, true); ballHand = a; }
    else if (!back || armsUp) {
      const a = hand(shL, hl, true), b = hand(shR, hr, true);
      if (pose === 'dribble') ballHand = st.dribL ? a : b;
      else if (pose === 'reach') ballHand = b;
      else ballHand = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    if (!ballHand) ballHand = { x: cx, y: torsoTop + 6 };
    res.hx = ballHand.x - cx; res.hy = ballHand.y - FY;
    res.ballBehind = back && !armsUp;
    res.shake = shake;
    return res;
  };
  S.lookKey = (l) => (l.key = [l.skin, l.hair, l.hairStyle, l.band, l.eye].join(','));

  // ---------------------------------------------------------------- a portrait head for the HUD chips
  S.headIcon = function (L) { return head(L, 'front'); };

  // ---------------------------------------------------------------- the ball
  S.ball = function (r, spin) {
    r = GK.clamp(Math.round(r), 2, 7); spin = spin | 0;
    const key = 'ball|' + r + '|' + (spin % 4);
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(r * 2 + 2, r * 2 + 2);
    const ctr = r + 1;
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
      const d = Math.hypot(xx + 0.5, yy + 0.5);
      if (d > r + 0.1) continue;
      let col = '#e2731e';
      if (d > r - 0.9) col = '#6a2a0c';
      else if (xx < 0 && yy < 0 && d < r * 0.7) col = '#f6a050';
      else if (xx > 0 && yy > 0) col = '#c85c14';
      x.fillStyle = col; x.fillRect(ctr + xx, ctr + yy, 1, 1);
    }
    x.fillStyle = '#4a1e06';
    const s = spin % 4;
    if (r >= 3) {
      if (s % 2 === 0) { x.fillRect(ctr - r + 1, ctr, r * 2 - 1, 1); x.fillRect(ctr, ctr - r + 1, 1, r * 2 - 1); }
      else { for (let k = -r + 1; k < r; k++) { x.fillRect(ctr + k, ctr + k, 1, 1); if (Math.abs(k) < r - 1) x.fillRect(ctr + k, ctr - k, 1, 1); } }
    }
    cache.set(key, c);
    return c;
  };
})(window.GK);
