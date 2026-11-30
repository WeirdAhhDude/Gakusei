// Gakusei — procedural pixel-art sprites: players (realistic-ish proportions, shaded), the ball.
// Sprites are tiny canvases cached by look/direction/pose/frame, drawn with nearest-neighbour scaling.
'use strict';
(function (GK) {
  const S = (GK.sprites = {});
  const cache = new Map();
  const SW = 28, SH = 44, FEET_X = 14, FEET_Y = 41; // sprite canvas & where the feet are
  S.SW = SW; S.SH = SH; S.FX = FEET_X; S.FY = FEET_Y;

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  S.mk = mk;

  // tiny 3x5 digit font for jersey numbers
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
  function digits(x, n, cx, top, col, big) {
    const s = String(n), w = s.length * 4 - 1, x0 = Math.round(cx - w / 2);
    x.fillStyle = col;
    [...s].forEach((d, i) => { const m = DIG[+d]; for (let k = 0; k < 15; k++) if (m[k] === '1') x.fillRect(x0 + i * 4 + (k % 3), top + Math.floor(k / 3) * (big ? 1 : 1), 1, 1); });
  }

  // ---------------------------------------------------------------- the player figure
  // look: { skin, hair, hairStyle, jersey, trim, shorts, num, n (number), sock, shoe, h (height cm) }
  // dir: 'down' (facing the camera), 'up' (back), 'side' (facing left; right is mirrored)
  // pose: idle | run | dribble | hold | shoot | jump | defend | screen | reach | celebrate
  S.player = function (look, dir, pose, frame) {
    const key = [look.key, dir, pose, frame].join('|');
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(SW, SH);
    draw(x, look, dir, pose, frame | 0);
    cache.set(key, c);
    if (cache.size > 900) cache.delete(cache.keys().next().value);
    return c;
  };
  S.lookKey = (l) => (l.key = [l.skin, l.hair, l.hairStyle, l.jersey, l.trim, l.shorts, l.num, l.n, l.h, l.shoe].join(','));

  function draw(x, L, dir, pose, f) {
    const px = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    const skin = L.skin, skinD = GK.shade(skin, 0.78), skinL = GK.shade(skin, 1.08), skinO = GK.shade(skin, 0.5);
    const hair = L.hair, hairL = GK.shade(hair, 1.35), hairO = GK.shade(hair, 0.6);
    const jer = L.jersey, jerD = GK.shade(jer, 0.8), jerL = GK.shade(jer, 1.08), jerO = GK.shade(jer, 0.55);
    const trim = L.trim, sh = L.shorts, shD = GK.shade(sh, 0.78), shO = GK.shade(sh, 0.55);
    const sock = L.sock || '#f4f4f0', shoe = L.shoe || '#22222a', shoeL = GK.shade(shoe, 1.6);
    // height: taller players get longer legs / torso (± a couple of pixels)
    const tall = GK.clamp(Math.round((L.h - 182) / 6), -2, 3);
    const legX = tall > 0 ? Math.ceil(tall / 2) : Math.ceil(tall / 2), torX = tall - legX; // extra rows
    const run = pose === 'run' || pose === 'dribble';
    const bob = run && (f === 1 || f === 3) ? 1 : 0;
    const crouch = pose === 'defend' || pose === 'screen' ? 1 : 0;
    const air = pose === 'jump' || pose === 'shoot';
    // vertical layout (bottom-up from the feet)
    const shoeTop = FEET_Y - 2;
    const sockTop = shoeTop - 2;
    const kneeY = sockTop - 4 - legX + crouch;
    const shortsBot = kneeY + 1;
    const shortsTop = shortsBot - 5;
    const torsoBot = shortsTop;
    const torsoTop = torsoBot - 9 - torX + crouch;
    const neckY = torsoTop - 1;
    const headBot = neckY;
    const headTop = headBot - 6;
    const o = bob + (air ? -1 : 0); // everything above the hips moves with the bob
    const cx = FEET_X;

    // ---------------------------------------------------------- legs & shoes
    const legs = () => {
      if (dir === 'side') {
        // stride: front leg / back leg alternate
        const st = run ? [2, 0, -2, 0][f] : pose === 'defend' ? 2 : 0;
        const leg = (dx, near) => {
          const col = near ? skin : skinD;
          px(cx - 1 + dx, shortsBot, 2, kneeY - shortsBot + 3, col);
          px(cx - 1 + dx, sockTop, 2, 2, near ? sock : GK.shade(sock, 0.85));
          px(cx - 2 + dx, shoeTop, 4, 2, near ? shoe : GK.shade(shoe, 0.8)); px(cx - 2 + dx, shoeTop + 1, 4, 1, near ? shoeL : shoe);
        };
        leg(-st, false); leg(st, true);
        return;
      }
      const spread = pose === 'defend' ? 3 : pose === 'screen' ? 2 : 1;
      const lift = run ? [[-1, 0], [0, 0], [0, -1], [0, 0]][f] : [0, 0];
      const leg = (side, up) => {
        const lx = side < 0 ? cx - 2 - spread : cx + spread;
        px(lx, shortsBot, 2, sockTop - shortsBot + up, skin);
        px(lx + (side < 0 ? 0 : 1), shortsBot, 1, sockTop - shortsBot + up, side < 0 ? skinL : skinD);
        px(lx, kneeY + up, 2, 1, skinD); // knee
        px(lx, sockTop + up, 2, 2, sock);
        px(lx - (side < 0 ? 1 : 0), shoeTop + up, 3, 2, shoe); px(lx - (side < 0 ? 1 : 0), shoeTop + 1 + up, 3, 1, shoeL);
      };
      leg(-1, lift[0]); leg(1, lift[1]);
    };

    // ---------------------------------------------------------- shorts
    const shorts = () => {
      const T = shortsTop + o, B = shortsBot + o;
      if (dir === 'side') { px(cx - 3, T, 6, B - T + 1, sh); px(cx + 1, T, 2, B - T + 1, shD); px(cx - 3, T, 6, 1, trim); return; }
      const w = pose === 'defend' ? 11 : 9;
      px(cx - Math.floor(w / 2), T, w, B - T + 1, sh);
      px(cx - Math.floor(w / 2), T, w, 1, shO);                         // waistband
      px(cx - Math.floor(w / 2), T + 1, 1, B - T, trim); px(cx + Math.ceil(w / 2) - 1, T + 1, 1, B - T, trim); // side stripes
      px(cx, B - 1, 1, 2, shO);                                          // between the legs
      px(cx + 1, T + 1, Math.ceil(w / 2) - 2, B - T - 1, shD);           // shade right half
    };

    // ---------------------------------------------------------- torso (jersey, tank top)
    const torso = () => {
      const T = torsoTop + o, B = torsoBot + o;
      if (dir === 'side') {
        px(cx - 3, T, 6, B - T, jer); px(cx + 1, T, 2, B - T, jerD); px(cx - 3, T, 1, B - T, jerO);
        px(cx - 2, T, 3, 1, trim);
        return;
      }
      // shoulders (skin) and the tank top
      px(cx - 5, T, 11, 2, skin); px(cx + 3, T, 3, 2, skinD); px(cx - 5, T, 1, 2, skinO); px(cx + 5, T, 1, 2, skinO);
      px(cx - 4, T + 1, 9, B - T - 1, jer);
      px(cx - 3, T, 7, 1, jer);
      px(cx + 2, T + 1, 3, B - T - 1, jerD);       // shaded side
      px(cx - 4, T + 1, 1, B - T - 1, jerO);       // outline
      px(cx + 4, T + 1, 1, B - T - 1, jerO);
      if (dir === 'down') {
        px(cx - 1, T, 3, 1, skin);                 // neckline (a small U trimmed in the team colour)
        px(cx - 2, T, 1, 1, trim); px(cx + 2, T, 1, 1, trim); px(cx - 1, T + 1, 3, 1, trim);
        px(cx - 4, T + 1, 1, 3, trim); px(cx + 4, T + 1, 1, 3, trim); // armholes
        digits(x, L.n, cx + 0.5, T + 3, L.num);
      } else {
        px(cx - 4, T + 1, 1, 3, trim); px(cx + 4, T + 1, 1, 3, trim);
        digits(x, L.n, cx + 0.5, T + 2, L.num, true);
      }
    };

    // ---------------------------------------------------------- head
    const head = () => {
      const T = headTop + o, B = headBot + o;
      if (dir === 'side') {
        px(cx - 2, T + 1, 5, 5, skin); px(cx - 3, T + 3, 1, 1, skin); // nose
        px(cx - 2, T + 5, 4, 1, skinD);
        px(cx - 1, T + 3, 1, 1, '#2a1c18');                         // eye
        px(cx - 1, T, 5, 2, hair); px(cx + 1, T + 1, 3, 3, hair); px(cx - 2, T + 1, 1, 1, hair); // hair, back of head
        px(cx, T, 2, 1, hairL);
        px(cx + 1, T + 4, 1, 1, skinD);                             // ear
        px(cx - 1, B, 3, 1, skinD);                                 // neck
        return;
      }
      px(cx - 2, T, 5, 6, skin); px(cx + 2, T + 1, 1, 5, skinD); px(cx - 2, T + 5, 5, 1, skinD);
      px(cx - 3, T + 2, 1, 2, skinD); px(cx + 3, T + 2, 1, 2, skinD); // ears
      px(cx - 1, B, 3, 1, skinD);                                     // neck
      if (dir === 'down') {
        px(cx - 1, T + 3, 1, 1, '#2a1c18'); px(cx + 1, T + 3, 1, 1, '#2a1c18'); // eyes
        px(cx - 1, T + 2, 1, 1, GK.shade(hair, 0.9)); px(cx + 1, T + 2, 1, 1, GK.shade(hair, 0.9)); // brows
        px(cx, T + 4, 1, 1, skinD);                                     // nose shadow
        // hair: short, slightly messy fringe
        px(cx - 2, T - 1, 5, 2, hair); px(cx - 3, T, 1, 2, hair); px(cx + 3, T, 1, 2, hair); px(cx - 2, T + 1, 2, 1, hair); px(cx + 2, T + 1, 1, 1, hair);
        px(cx - 1, T - 1, 2, 1, hairL);
        px(cx - 3, T - 1, 1, 1, hairO); px(cx + 3, T - 1, 1, 1, hairO);
      } else {
        px(cx - 2, T - 1, 5, 6, hair); px(cx - 3, T, 1, 4, hair); px(cx + 3, T, 1, 4, hair); px(cx - 1, T - 1, 2, 1, hairL); px(cx + 2, T + 1, 1, 4, hairO);
        px(cx - 2, T + 5, 5, 1, skinD);
      }
    };

    // ---------------------------------------------------------- arms (pose-dependent)
    const arm = (X, Y, w, h, near = true) => { px(X, Y, w, h, near ? skin : skinD); if (w > 1) px(X + w - 1, Y, 1, h, skinD); };
    const hand = (X, Y) => { px(X, Y, 2, 2, skin); px(X + 1, Y + 1, 1, 1, skinD); };
    const arms = () => {
      const T = torsoTop + o;
      if (dir === 'side') {
        // one near arm visible (the far one peeks behind the torso)
        if (pose === 'shoot' || pose === 'jump') { arm(cx - 2, T - 6, 2, 7); hand(cx - 3, T - 8); return; }
        if (pose === 'hold') { arm(cx - 2, T + 1, 2, 4); arm(cx - 4, T + 4, 3, 2); hand(cx - 5, T + 4); return; }
        if (pose === 'reach') { arm(cx - 2, T + 1, 2, 3); arm(cx - 7, T + 3, 6, 2); hand(cx - 9, T + 3); return; }
        if (pose === 'defend') { arm(cx - 2, T + 1, 2, 3); arm(cx - 6, T + 1, 5, 2); hand(cx - 8, T); return; }
        if (pose === 'screen') { arm(cx - 2, T + 1, 2, 4); arm(cx - 3, T + 4, 4, 2); return; }
        if (pose === 'dribble') { arm(cx - 2, T + 1, 2, 5); arm(cx - 4, T + 5, 3, 2); hand(cx - 5, T + 6); return; }
        const sw = run ? [-2, 0, 2, 0][f] : 0;
        arm(cx - 1 + Math.sign(sw), T + 1, 2, 5); arm(cx - 1 + sw, T + 6, 2, 3); hand(cx - 1 + sw, T + 9);
        return;
      }
      const L0 = cx - 6, R0 = cx + 5; // left and right arm columns
      if (pose === 'shoot' || pose === 'jump' || pose === 'celebrate') {
        const lift = pose === 'celebrate' && f % 2 ? 1 : 0;
        arm(L0 + 1, T - 6 - lift, 2, 8); arm(R0, T - 6 - lift, 2, 8); hand(L0 + 1, T - 8 - lift); hand(R0, T - 8 - lift);
        return;
      }
      if (pose === 'defend') {
        // arms spread wide, hands active
        arm(L0 - 3, T, 4, 2); arm(L0 - 5, T - 2, 2, 3); hand(L0 - 6, T - 4);
        arm(R0, T, 4, 2); arm(R0 + 3, T - 2, 2, 3); hand(R0 + 4, T - 4);
        return;
      }
      if (pose === 'screen') {
        arm(L0, T + 1, 2, 4); arm(R0, T + 1, 2, 4);
        px(cx - 4, T + 5, 9, 2, skin); px(cx - 4, T + 6, 9, 1, skinD); // forearms crossed in front of the chest
        return;
      }
      if (pose === 'hold') {
        arm(L0, T + 1, 2, 4); arm(R0, T + 1, 2, 4); arm(L0 + 1, T + 5, 3, 2); arm(R0 - 2, T + 5, 3, 2);
        return;
      }
      if (pose === 'reach') {
        arm(L0, T + 1, 2, 7); hand(L0, T + 8);
        arm(R0, T + 1, 2, 3); arm(R0 + 1, T + 3, 3, 2); arm(R0 + 3, T + 4, 2, 4); hand(R0 + 3, T + 8);
        return;
      }
      if (pose === 'dribble') {
        const sw = [0, 1, 0, -1][f];
        arm(L0, T + 1, 2, 7 + sw); hand(L0, T + 8 + sw);
        arm(R0, T + 1, 2, 4); arm(R0 + 1, T + 5, 2, 4); hand(R0 + 1, T + 9);
        return;
      }
      const sw = run ? [1, 0, -1, 0][f] : 0;
      arm(L0, T + 1, 2, 8 + sw); hand(L0, T + 9 + sw);
      arm(R0, T + 1, 2, 8 - sw); hand(R0, T + 9 - sw);
    };

    // paint order: back arms for 'up', legs, shorts, torso, head, arms in front
    legs(); shorts(); torso();
    if (dir === 'up') { arms(); head(); } else { head(); arms(); }
  }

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
      if (d > r - 0.9) col = '#7a3410';
      else if (xx < 0 && yy < 0 && d < r * 0.7) col = '#f39a4a';
      else if (xx > 0 && yy > 0) col = '#c85c14';
      x.fillStyle = col; x.fillRect(ctr + xx, ctr + yy, 1, 1);
    }
    // seams (rotate a little between spin frames)
    x.fillStyle = '#5a2408';
    const s = spin % 4;
    if (r >= 3) {
      if (s % 2 === 0) { x.fillRect(ctr - r + 1, ctr, r * 2 - 1, 1); x.fillRect(ctr, ctr - r + 1, 1, r * 2 - 1); }
      else { for (let k = -r + 1; k < r; k++) { x.fillRect(ctr + k, ctr + k, 1, 1); if (Math.abs(k) < r - 1) x.fillRect(ctr + k, ctr - k, 1, 1); } }
    }
    cache.set(key, c);
    return c;
  };
})(window.GK);
