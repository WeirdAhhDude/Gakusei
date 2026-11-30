// Gakusei — pixel characters on a cheap paper-doll rig (animal students, Mirehollow-style but sharper).
// A character is ONE line of data: species + colours (+ an optional headband). Heads and jerseys are tiny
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

  // ---------------------------------------------------------------- species (what makes a head a head)
  // ears: tri | big | round | long · muzzle: 1 small / 2 long snout · tail: see drawTail
  S.SPECIES = {
    dog: { ears: 'tri', muzzle: 2, tail: 'curl', cheeks: true },
    fox: { ears: 'big', muzzle: 2, tail: 'bushy', cheeks: true, tips: true },
    wolf: { ears: 'big', muzzle: 2, tail: 'bushy' },
    cat: { ears: 'tri', muzzle: 1, tail: 'thin' },
    tiger: { ears: 'round', muzzle: 1, tail: 'striped', stripes: true },
    lion: { ears: 'round', muzzle: 1, tail: 'tuft', mane: true },
    bear: { ears: 'round', muzzle: 2, tail: 'stub' },
    panda: { ears: 'round', muzzle: 1, tail: 'stub', patches: true },
    rabbit: { ears: 'long', muzzle: 1, tail: 'puff' },
    tanuki: { ears: 'round', muzzle: 2, tail: 'ringed', mask: true },
    boar: { ears: 'tri', muzzle: 3, tail: 'thin', tusks: true },
  };

  // ---------------------------------------------------------------- the head (cached per look & view)
  // canvas 19×22, head box x 4..14, y 10..20, neck at (9, 21). Views: front, back, side (facing left).
  const HW = 19, HH = 22;
  function head(L, view) {
    const key = 'h|' + L.key + '|' + view;
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(HW, HH);
    const sp = S.SPECIES[L.species] || S.SPECIES.dog;
    const fur = L.fur, fur2 = L.fur2 || sh(fur, 1.5), out = sh(fur, 0.42), dark = L.dark || sh(fur, 0.55);
    const earCol = sp.patches ? '#1e1c22' : fur, inner = sp.patches ? '#3a3640' : L.inner || '#e8a0a0';
    const side = view === 'side', back = view === 'back';
    const T = 10; // head top
    const ox = side ? 0 : 0;
    // mane goes behind everything
    if (sp.mane) blob(x, [[T - 2, 5, 13], [T - 1, 3, 15], [T, 2, 16], [T + 1, 2, 16], [T + 2, 1, 17], [T + 3, 1, 17], [T + 4, 1, 17], [T + 5, 1, 17], [T + 6, 1, 17], [T + 7, 2, 16], [T + 8, 2, 16], [T + 9, 3, 15], [T + 10, 5, 13]], L.mane || '#8a4a1a', sh(L.mane || '#8a4a1a', 0.5));
    // ears
    const ear = (ex, mirror) => {
      const s = mirror ? -1 : 1, X = (dx) => ex + dx * s;
      if (sp.ears === 'tri') { blob(x, [[T - 3, Math.min(X(0), X(0)), Math.max(X(0), X(0))], [T - 2, Math.min(X(0), X(1)), Math.max(X(0), X(1))], [T - 1, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T, Math.min(X(0), X(3)), Math.max(X(0), X(3))]], earCol, out); if (!back) px(x, X(1) - (mirror ? 0 : 0), T - 1, 1, 1, inner); }
      else if (sp.ears === 'big') { blob(x, [[T - 5, Math.min(X(0), X(0)), Math.max(X(0), X(0))], [T - 4, Math.min(X(0), X(1)), Math.max(X(0), X(1))], [T - 3, Math.min(X(0), X(1)), Math.max(X(0), X(1))], [T - 2, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 1, Math.min(X(0), X(3)), Math.max(X(0), X(3))], [T, Math.min(X(0), X(3)), Math.max(X(0), X(3))]], earCol, out); if (sp.tips) { px(x, X(0), T - 5, 1, 2, '#2a1a14'); } if (!back) { px(x, X(1), T - 2, 1, 2, inner); } }
      else if (sp.ears === 'round') { blob(x, [[T - 3, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 2, Math.min(X(-1), X(3)), Math.max(X(-1), X(3))], [T - 1, Math.min(X(-1), X(3)), Math.max(X(-1), X(3))], [T, Math.min(X(0), X(2)), Math.max(X(0), X(2))]], earCol, out); if (!back) px(x, X(1), T - 2, 1, 2, inner); }
      else if (sp.ears === 'long') { blob(x, [[T - 9, Math.min(X(0), X(1)), Math.max(X(0), X(1))], [T - 8, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 7, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 6, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 5, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 4, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 3, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 2, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T - 1, Math.min(X(0), X(2)), Math.max(X(0), X(2))], [T, Math.min(X(0), X(2)), Math.max(X(0), X(2))]], earCol, out); if (!back) px(x, X(1), T - 7, 1, 6, inner); }
    };
    if (side) ear(9, false);
    else { ear(5, false); ear(13, true); }
    // the head itself
    const rows = side
      ? [[T, 6, 12], [T + 1, 5, 13], [T + 2, 4, 14], [T + 3, 4, 14], [T + 4, 4, 14], [T + 5, 4, 14], [T + 6, 4, 14], [T + 7, 4, 14], [T + 8, 5, 13], [T + 9, 6, 12]]
      : [[T, 6, 12], [T + 1, 5, 13], [T + 2, 4, 14], [T + 3, 4, 14], [T + 4, 4, 14], [T + 5, 4, 14], [T + 6, 4, 14], [T + 7, 4, 14], [T + 8, 5, 13], [T + 9, 6, 12]];
    blob(x, rows, fur, out);
    px(x, 4, T + 6, 1, 2, sh(fur, 0.85)); px(x, 14, T + 6, 1, 2, sh(fur, 0.85)); // jaw shade
    if (!back) px(x, 6, T + 1, 3, 1, sh(fur, 1.12)); // top light
    // a headband
    const band = (y) => { if (!L.band) return; px(x, 4, y, 11, 1, L.band); px(x, 4, y + 1, 11, 1, sh(L.band, 0.75)); };
    if (back) {
      band(T + 2);
      if (L.band) { px(x, 8, T + 3, 1, 3, L.band); px(x, 10, T + 3, 1, 2, sh(L.band, 0.75)); } // knot tails
      if (sp.stripes) { px(x, 7, T + 1, 1, 2, dark); px(x, 9, T + 1, 1, 3, dark); px(x, 11, T + 1, 1, 2, dark); px(x, 5, T + 5, 2, 1, dark); px(x, 12, T + 5, 2, 1, dark); }
      px(x, 6, T + 8, 7, 1, sh(fur, 0.82)); // nape
      if (L.tuft) px(x, 8, T - 1, 3, 2, L.tuft);
      c._top = T - (sp.ears === 'long' ? 9 : sp.ears === 'big' ? 5 : 3);
      cache.set(key, c); return c;
    }
    const eye = L.eye || '#1a1418';
    if (side) {
      // snout to the left
      if (sp.muzzle >= 2) { blob(x, [[T + 5, 1, 5], [T + 6, 0, 5], [T + 7, 0, 5], [T + 8, 1, 5]], fur2, out); px(x, 0, T + 5, 2, 2, sp.muzzle === 3 ? '#c87a8a' : '#1a1418'); }
      else { blob(x, [[T + 6, 2, 5], [T + 7, 2, 5]], fur2, out); px(x, 2, T + 6, 1, 1, '#c86a7a'); }
      if (sp.tusks) px(x, 2, T + 9, 1, 1, '#f4f0e0');
      if (sp.mask) px(x, 4, T + 3, 5, 2, '#2a2228');
      if (sp.patches) px(x, 5, T + 3, 3, 2, '#1e1c22');
      px(x, 6, T + 3, 1, 2, eye); px(x, 6, T + 3, 1, 1, sp.mask || sp.patches ? '#f4f0e8' : eye);
      if (sp.stripes) { px(x, 9, T + 1, 1, 2, dark); px(x, 12, T + 2, 1, 2, dark); px(x, 11, T + 6, 2, 1, dark); }
      if (sp.cheeks) px(x, 5, T + 7, 4, 2, fur2);
      band(T + 1);
      if (L.tuft) px(x, 7, T - 1, 4, 2, L.tuft);
      c._top = T - (sp.ears === 'long' ? 9 : sp.ears === 'big' ? 5 : 3);
      cache.set(key, c); return c;
    }
    // ---- front face
    if (sp.cheeks) { px(x, 4, T + 6, 2, 3, fur2); px(x, 13, T + 6, 2, 3, fur2); }
    if (sp.stripes) { px(x, 9, T + 1, 1, 2, dark); px(x, 7, T + 1, 1, 1, dark); px(x, 11, T + 1, 1, 1, dark); px(x, 4, T + 5, 2, 1, dark); px(x, 13, T + 5, 2, 1, dark); }
    if (sp.mask) { px(x, 5, T + 3, 9, 2, '#2a2228'); }
    if (sp.patches) { px(x, 5, T + 3, 3, 3, '#1e1c22'); px(x, 11, T + 3, 3, 3, '#1e1c22'); }
    // eyes (with a glint) — small, slightly narrow: less cartoon
    const lit = sp.mask || sp.patches ? '#f4f0e8' : '#fff8ec';
    px(x, 6, T + 3, 2, 2, eye); px(x, 11, T + 3, 2, 2, eye); px(x, 6, T + 3, 1, 1, lit); px(x, 11, T + 3, 1, 1, lit);
    px(x, 6, T + 2, 2, 1, sh(fur, 0.7)); px(x, 11, T + 2, 2, 1, sh(fur, 0.7)); // brows
    // muzzle
    if (sp.muzzle >= 2) { blob(x, [[T + 5, 7, 11], [T + 6, 6, 12], [T + 7, 6, 12], [T + 8, 7, 11]], fur2, null); px(x, 8, T + 5, 3, 2, sp.muzzle === 3 ? '#c87a8a' : '#1a1418'); px(x, 9, T + 7, 1, 1, sh(fur2, 0.7)); }
    else { blob(x, [[T + 6, 8, 10], [T + 7, 7, 11]], fur2, null); px(x, 9, T + 6, 1, 1, '#c86a7a'); px(x, 9, T + 8, 1, 1, sh(fur2, 0.65)); }
    if (sp.tusks) { px(x, 6, T + 8, 1, 1, '#f4f0e0'); px(x, 12, T + 8, 1, 1, '#f4f0e0'); }
    band(T + 1);
    if (L.tuft) px(x, 8, T - 1, 3, 2, L.tuft);
    c._top = T - (sp.ears === 'long' ? 9 : sp.ears === 'big' ? 5 : 3);
    cache.set(key, c); return c;
  }

  // ---------------------------------------------------------------- the jersey (cached per team look & view)
  function torso(L, view, h) {
    const key = 't|' + [L.jersey, L.trim, L.num, L.n, L.fur, view, h].join('|');
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(16, h + 2);
    const jer = L.jersey, jo = sh(jer, 0.5), jd = sh(jer, 0.8), trim = L.trim, fur = L.fur;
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

  // ---------------------------------------------------------------- tails (live, they sway)
  function drawTail(x, L, x0, y0, dx, dy, sway) {
    const sp = S.SPECIES[L.species] || S.SPECIES.dog, fur = L.fur, fur2 = L.fur2 || sh(fur, 1.5), d = sh(fur, 0.5);
    const ex = x0 + dx + sway, ey = y0 + dy;
    switch (sp.tail) {
      case 'bushy': pline(x, x0, y0, ex, ey, 3, d); pline(x, x0, y0, ex, ey, 2, fur); px(x, ex - 1, ey - 1, 3, 3, sp.tips || L.species === 'fox' ? '#f6efe4' : fur2); break;
      case 'curl': pline(x, x0, y0, x0 + dx * 0.6 + sway, y0 + dy, 2, fur); px(x, x0 + dx * 0.6 + sway - 1, y0 + dy - 2, 3, 2, fur2); break;
      case 'thin': pline(x, x0, y0, ex, ey, 1, fur); px(x, ex, ey - 1, 1, 1, fur); break;
      case 'striped': pline(x, x0, y0, ex, ey, 1, fur); px(x, (x0 + ex) / 2, (y0 + ey) / 2, 1, 1, '#1e1a18'); px(x, ex, ey, 1, 1, '#1e1a18'); break;
      case 'tuft': pline(x, x0, y0, ex, ey, 1, fur); px(x, ex - 1, ey - 1, 2, 2, L.mane || '#6a3a18'); break;
      case 'stub': px(x, x0 - 1, y0 - 1, 3, 2, L.species === 'panda' ? '#1e1c22' : fur); break;
      case 'puff': px(x, x0 - 1, y0 - 1, 3, 3, fur2); break;
      case 'ringed': pline(x, x0, y0, ex, ey, 3, fur); px(x, (x0 * 2 + ex) / 3 - 1, (y0 * 2 + ey) / 3, 3, 1, '#2a2228'); px(x, (x0 + ex * 2) / 3 - 1, (y0 + ey * 2) / 3, 3, 1, '#2a2228'); break;
    }
  }

  // ---------------------------------------------------------------- the composite: one player, one pose, this frame
  // st = { view: front|back|side (side faces left; the caller mirrors), pose, t, phase, stride 0..1,
  //        aim (screen angle, for reach/pass), bounce 0..1 (dribble), shake }
  // returns { hx, hy } (the ball hand, relative to the feet) and ballBehind (draw the held ball first)
  S.compose = function (cv, L, st) {
    const x = cv.getContext('2d'); x.clearRect(0, 0, S.CW, S.CH);
    const view = st.view, side = view === 'side', back = view === 'back', pose = st.pose, t = st.t || 0;
    const fur = L.fur, fur2 = L.fur2 || sh(fur, 1.5), furD = sh(fur, 0.78), out = sh(fur, 0.42);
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
        const drop = Math.round(4 + bnc * 4);
        if (side) { hl = { x: -3, y: drop }; hr = { x: 2, y: 4 }; } else { hl = { x: -3, y: 4 }; hr = { x: 2, y: drop }; }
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
    const tailSway = Math.round(Math.sin(t * 3 + ph * 0.5) * 1.5);
    if (!back && !side) drawTail(x, L, cx + 4, hipY - 1, 3, -3, tailSway);           // peeks out the side
    if (side) drawTail(x, L, cx + 3, hipY - 1, 5, -2, tailSway);
    // far arm (behind the body) for side views; both arms behind for back views when they're low
    const armsUp = pose === 'shoot' || pose === 'jump' || pose === 'defend' || pose === 'celebrate' || pose === 'stagger' || pose === 'reach';
    let ballHand = null;
    if (side) hand(shR, hr, false);
    if (back && !armsUp) { const a = hand(shL, hl, true), b = hand(shR, hr, true); ballHand = pose === 'dribble' ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    // legs and shorts
    if (side) { leg(cx + 1, rf, false); leg(cx, lf, true); }
    else { leg(cx - 2, lf, true); leg(cx + 2, rf, true); }
    const sw = side ? 6 : 10, sx0 = cx - (side ? 3 : 5);
    px(x, sx0 - 1, shortsTop, sw + 2, 5, sh(L.shorts, 0.5));
    px(x, sx0, shortsTop, sw, 5, L.shorts); px(x, sx0, shortsTop + 4, sw, 1, sh(L.shorts, 0.82));
    if (!side) { px(x, sx0, shortsTop + 1, 1, 4, L.trim); px(x, sx0 + sw - 1, shortsTop + 1, 1, 4, L.trim); px(x, cx, shortsTop + 3, 1, 2, sh(L.shorts, 0.6)); }
    if (back) drawTail(x, L, cx, hipY - 1, 2, 4, tailSway);                                // in front of the shorts from behind
    // torso + head
    x.drawImage(tor, cx - 8, torsoTop - 1);
    const hy0 = headNeck - HH + 1;
    x.drawImage(hd, cx - 9, hy0 + (pose === 'stagger' ? Math.round(Math.sin(t * 30)) : 0));
    res.top = hy0 + (hd._top || 7) - 1 - FY; // head top, relative to the feet
    // near/front arms
    if (side) { const a = hand(shL, hl, true); ballHand = a; }
    else if (!back || armsUp) {
      const a = hand(shL, hl, true), b = hand(shR, hr, true);
      if (pose === 'dribble') ballHand = b;
      else if (pose === 'reach') ballHand = b;
      else ballHand = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    if (!ballHand) ballHand = { x: cx, y: torsoTop + 6 };
    res.hx = ballHand.x - cx; res.hy = ballHand.y - FY;
    res.ballBehind = back && !armsUp;
    res.shake = shake;
    return res;
  };
  S.lookKey = (l) => (l.key = [l.species, l.fur, l.fur2, l.band, l.mane, l.tuft, l.eye].join(','));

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
