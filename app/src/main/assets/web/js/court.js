// Gakusei — the gym, seen from behind your own basket (portrait): the hoop you attack is at the top,
// the one you defend is at the bottom (drawn see-through so it never hides the play). A prerendered
// Japanese school gym floor (FIBA court, parquet, other sports' lines, banners, benches, stands) plus
// the hoops, drawn live because they have height and a net that swishes.
// Ground coordinates here are (u, v): u across the court (0..15), v down the screen (0 = top baseline).
'use strict';
(function (GK) {
  const C = GK.COURT;
  // P px per metre on the floor, ZS px per metre of height, CS how much bigger players are drawn
  const V = (GK.view = { P: 21, ZS: 22, U0: -4.4, U1: 19.4, V0: -9.4, V1: 43 });
  const gym = (GK.gym = {});

  // skin: 'arena' (the default), 'seirin' (the high school's own gym: cream walls, lighter boards, a few students
  // watching from the folded bleachers), 'street' (an outdoor court: asphalt, painted lines, a chain fence)
  // 'host': any school's own gym — the walls, banners, floor tone and paint in that school's colours
  gym.build = function (home, away, skin, host0) {
    const host = host0 || home;
    const light = (c) => { const v = parseInt(String(c).slice(1, 7), 16); return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 > 150; };
    const hc = light(host.jersey) ? host.trim : host.jersey, hh = [...String(host.name)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 1000, 7) / 1000;
    const SK = skin === 'host' ? { wall: GK.shade(hc, 0.42), wallLine: GK.shade(hc, 0.55), rail: GK.shade(hc, 0.7), floor: GK.shade('#d29a5e', 0.9 + hh * 0.18), crowd: 0.35, lines: true }
      : skin === 'seirin' ? { wall: '#d8d0bf', wallLine: '#e4dccd', rail: '#b4a890', floor: '#ddb072', crowd: 0.86, lines: true }
      : skin === 'street' ? { wall: '#3c5a3a', wallLine: '#7a8a7a', rail: '#8a8e92', floor: '#4a4c52', crowd: 0.93, asphalt: true, lines: false }
      : { wall: '#2b3138', wallLine: '#343b44', rail: '#3a4048', floor: '#d29a5e', crowd: 0.16, lines: true };
    gym.skin = skin || 'arena';
    const P = V.P, W = Math.round((V.U1 - V.U0) * P), H = Math.round((V.V1 - V.V0) * P);
    const [c, x] = GK.sprites.mk(W, H);
    const X = (u) => Math.round((u - V.U0) * P), Y = (v) => Math.round((v - V.V0) * P);
    const rnd = GK.seeded(7);
    const L = C.L, CW = C.W;

    // ---------------------------------------------------------- the end wall (behind the hoop you attack)
    x.fillStyle = SK.wall; x.fillRect(0, 0, W, Y(-3.4));
    x.fillStyle = SK.wallLine; for (let i = 0; i < W; i += SK.asphalt ? 6 : 22) x.fillRect(i, 0, 1, Y(-3.4));
    if (SK.asphalt) { for (let i = 0; i < Y(-3.4); i += 6) { x.fillStyle = 'rgba(200,210,200,0.35)'; x.fillRect(0, i, W, 1); } }
    x.fillStyle = '#1c2026'; x.fillRect(0, Y(-3.4), W, 3);
    x.fillStyle = SK.rail; x.fillRect(0, Y(-3.4) - 6, W, 2); // padded wall rail
    const banner = (cx, cy, text, bg, fg, w, h = 20, font = 13) => {
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(cx - w / 2 + 2, cy + 2, w, h);
      x.fillStyle = bg; x.fillRect(cx - w / 2, cy, w, h);
      x.fillStyle = GK.shade(bg, 0.72); x.fillRect(cx - w / 2, cy + h - 2, w, 2);
      x.fillStyle = fg; x.font = `bold ${font}px "Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, cx, cy + h / 2);
    };
    const wb = Y(-3.4); // the bottom of the wall
    // high windows letting the afternoon in
    for (let i = 0; i < (SK.asphalt ? 0 : 8); i++) { const wx = 8 + i * 40; x.fillStyle = '#1a2230'; x.fillRect(wx, 6, 26, 16); x.fillStyle = '#9ac0e0'; x.fillRect(wx + 1, 7, 24, 14); x.fillStyle = '#c8e0f4'; x.fillRect(wx + 1, 7, 24, 4); x.fillStyle = '#1a2230'; x.fillRect(wx + 12, 7, 1, 14); }
    banner(X(7.5), wb - 34, SK.asphalt ? 'ストバス · STREET' : host.jp + ' バスケ部', SK.asphalt ? '#e8b830' : host.trim, SK.asphalt ? '#1a1a1a' : '#ffffff', 150);
    banner(X(1.2), wb - 30, '必勝', '#f4efe4', '#b8232f', 40, 18, 12);
    banner(X(13.8), wb - 30, '一致団結', '#f4efe4', '#1d2b5a', 62, 18, 12);
    banner(X(-2.6), wb - 26, '闘魂', '#1d2b5a', '#e8b830', 34, 16, 11);
    banner(X(17.6), wb - 26, '全力', '#b8232f', '#ffffff', 34, 16, 11);
    // a clock on the wall
    x.fillStyle = '#f2efe6'; x.beginPath(); x.arc(X(7.5), wb - 52, 7, 0, 7); x.fill(); x.strokeStyle = '#4a3a30'; x.lineWidth = 1; x.stroke();
    x.fillStyle = '#2a2a2a'; x.fillRect(X(7.5), wb - 57, 1, 5); x.fillRect(X(7.5), wb - 52, 4, 1);

    // ---------------------------------------------------------- the floor: honey maple, boards running along the court
    const fy0 = Y(-3.4) + 3;
    if (SK.asphalt) { x.fillStyle = SK.floor; x.fillRect(0, fy0, W, H - fy0); for (let i = 0; i < W * H / 14; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.07)'; x.fillRect(Math.floor(rnd() * W), fy0 + Math.floor(rnd() * (H - fy0)), 1, 1); } }
    for (let xx = 0; xx < (SK.asphalt ? 0 : W); xx += 3) {
      let yy = fy0 - Math.floor(rnd() * 40);
      while (yy < H) {
        const len = 26 + Math.floor(rnd() * 48), tone = 0.92 + rnd() * 0.14;
        x.fillStyle = GK.shade(SK.floor, tone); x.fillRect(xx, yy, 3, len);
        x.fillStyle = GK.shade(SK.floor, tone * 1.04); x.fillRect(xx, yy, 1, len);
        x.fillStyle = 'rgba(90,50,20,0.35)'; x.fillRect(xx, yy, 3, 1);
        yy += len;
      }
      x.fillStyle = 'rgba(80,45,18,0.2)'; x.fillRect(xx + 2, fy0, 1, H - fy0);
    }
    for (let i = 0; i < W * H / 60; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(120,70,30,0.12)' : 'rgba(255,235,200,0.08)'; x.fillRect(Math.floor(rnd() * W), fy0 + Math.floor(rnd() * (H - fy0)), 1, 2); }
    // the apron outside the lines: a darker stain
    x.fillStyle = 'rgba(70,35,10,0.24)';
    x.fillRect(0, fy0, W, Y(0) - fy0); x.fillRect(0, Y(L), W, H - Y(L)); x.fillRect(0, Y(0), X(0), Y(L) - Y(0)); x.fillRect(X(CW), Y(0), W - X(CW), Y(L) - Y(0));

    // ---------------------------------------------------------- other sports' lines (every Japanese school gym has them)
    const rectLine = (u0, v0, u1, v1, col) => { x.strokeStyle = col; x.lineWidth = 1; x.strokeRect(X(u0) + 0.5, Y(v0) + 0.5, X(u1) - X(u0), Y(v1) - Y(v0)); };
    if (SK.lines) {
    rectLine(3, 5, 12, 23, 'rgba(235,200,40,0.5)');
    x.fillStyle = 'rgba(235,200,40,0.5)'; [11, 14, 17].forEach((v) => x.fillRect(X(3), Y(v), X(12) - X(3), 1));
    rectLine(1.5, 1.2, 7.6, 14.6, 'rgba(60,170,110,0.42)');
    rectLine(7.4, 13.4, 13.5, 26.8, 'rgba(60,170,110,0.42)');
    rectLine(2.2, 2.4, 6.8, 13.4, 'rgba(70,120,210,0.32)');
    }

    // ---------------------------------------------------------- the basketball court
    const paint = host.paint, line = 'rgba(255,255,255,0.95)';
    x.strokeStyle = line; x.lineWidth = 1;
    const arc = (cu, cv, r, a0, a1, dashed) => { x.beginPath(); if (dashed) x.setLineDash([3, 3]); x.arc(X(cu) + 0.5, Y(cv) + 0.5, r * P, a0, a1); x.stroke(); x.setLineDash([]); };
    const hu = C.hoopY; // the hoops sit at the middle of the width
    for (const top of [true, false]) {
      const base = top ? 0 : L, dir = top ? 1 : -1, hv = top ? C.hoopX[0] : L - C.hoopX[0];
      // the key
      const kv0 = top ? 0 : L - C.keyLen;
      x.fillStyle = paint; x.fillRect(X(hu - C.keyW / 2), Y(kv0), X(hu + C.keyW / 2) - X(hu - C.keyW / 2), Y(kv0 + C.keyLen) - Y(kv0));
      x.strokeRect(X(hu - C.keyW / 2) + 0.5, Y(kv0) + 0.5, X(hu + C.keyW / 2) - X(hu - C.keyW / 2), Y(kv0 + C.keyLen) - Y(kv0));
      [1.75, 2.6, 3.45, 4.3].forEach((d) => { const my = Y(base + dir * d); x.fillStyle = line; x.fillRect(X(hu - C.keyW / 2) - 2, my, 2, 1); x.fillRect(X(hu + C.keyW / 2) + 1, my, 2, 1); });
      // free-throw circle: solid outside the key, dashed inside
      const ftv = base + dir * C.keyLen;
      arc(hu, ftv, C.ftR, top ? 0 : Math.PI, top ? Math.PI : Math.PI * 2, false);
      arc(hu, ftv, C.ftR, top ? Math.PI : 0, top ? Math.PI * 2 : Math.PI, true);
      // restricted area
      arc(hu, hv, C.restricted, top ? 0 : Math.PI, top ? Math.PI : Math.PI * 2, false);
      // three-point line: straight corners + the arc
      const ang = Math.asin((C.hoopY - C.cornerY) / C.three), cornerV = hv + dir * Math.cos(ang) * C.three;
      x.fillStyle = line;
      x.fillRect(X(C.cornerY), Math.min(Y(base), Y(cornerV)), 1, Math.abs(Y(cornerV) - Y(base)));
      x.fillRect(X(CW - C.cornerY), Math.min(Y(base), Y(cornerV)), 1, Math.abs(Y(cornerV) - Y(base)));
      if (top) arc(hu, hv, C.three, Math.PI / 2 - ang, Math.PI / 2 + ang, false); else arc(hu, hv, C.three, -Math.PI / 2 - ang, -Math.PI / 2 + ang, false);
    }
    // boundary, centre line and circle with the school crest
    x.strokeStyle = line; x.strokeRect(X(0) + 0.5, Y(0) + 0.5, X(CW) - X(0), Y(L) - Y(0));
    x.fillStyle = line; x.fillRect(X(0), Y(L / 2), X(CW) - X(0), 1);
    x.fillStyle = paint; x.beginPath(); x.arc(X(hu) + 0.5, Y(L / 2) + 0.5, C.centerR * P, 0, Math.PI * 2); x.fill();
    arc(hu, L / 2, C.centerR, 0, Math.PI * 2, false);
    x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = 'bold 22px "Hiragino Mincho ProN","Noto Serif JP","Yu Mincho",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(host.jp[0], X(hu) + 1, Y(L / 2) + 1);

    // ---------------------------------------------------------- left side: benches & the scorer's table
    x.fillStyle = 'rgba(30,20,12,0.35)'; x.fillRect(0, fy0, X(-1.2), H - fy0);
    const bench = (v0, v1, col, label) => {
      x.fillStyle = '#2c3038'; x.fillRect(X(-3.2), Y(v0), 10, Y(v1) - Y(v0));
      x.fillStyle = '#4a505a'; x.fillRect(X(-3.2), Y(v0), 3, Y(v1) - Y(v0));
      for (let v = v0 + 0.5; v < v1; v += 1.1) { x.fillStyle = col; x.fillRect(X(-3.2) + 3, Y(v), 6, 6); x.fillStyle = GK.shade(col, 0.7); x.fillRect(X(-3.2) + 3, Y(v) + 5, 6, 1); } // towels on the seats
      x.save(); x.translate(X(-1.9), Y((v0 + v1) / 2)); x.rotate(-Math.PI / 2); x.fillStyle = 'rgba(255,255,255,0.5)'; x.font = 'bold 9px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label + ' BENCH', 0, 0); x.restore();
    };
    bench(17.5, 24, home.trim, home.short); bench(4, 10.5, away.trim, away.short);
    x.fillStyle = '#20242c'; x.fillRect(X(-2.6), Y(11.6), 14, Y(16.4) - Y(11.6));
    x.save(); x.translate(X(-2.6) + 7, Y(14)); x.rotate(-Math.PI / 2); x.fillStyle = '#e8b830'; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('得点 SCORER', 0, 0); x.restore();
    x.fillStyle = line; [5.0, 8.0, 20.0, 23.0].forEach((v) => x.fillRect(X(0) - 6, Y(v), 6, 1)); // coaching box ticks

    // ---------------------------------------------------------- right side: the stands, packed with students
    const s0 = X(16.4);
    x.fillStyle = '#2a2420'; x.fillRect(s0, fy0, W - s0, H - fy0);
    for (let col = 0; col < 7; col++) {
      const xx = s0 + 4 + col * 6;
      x.fillStyle = col % 2 ? '#4a3a2c' : '#55432f'; x.fillRect(xx + 4, fy0, 2, H - fy0);
      for (let yy = fy0 + 2; yy < H - 4; yy += 4 + Math.floor(rnd() * 3)) {
        if (rnd() < SK.crowd) continue;
        const shirt = rnd.pick(['#f4efe4', '#b8232f', '#1d2b5a', '#2f6a4a', '#6a6a72', '#e8b830', '#e6e0d8', '#2a2a30']);
        x.fillStyle = shirt; x.fillRect(xx + 1, yy, 3, 3);
        x.fillStyle = rnd.pick(['#d29a5e', '#8a5a3a', '#e8d8c0', '#5a4a40', '#c8783a', '#f0ece4']); x.fillRect(xx, yy + 1, 2, 2); // a furry head
      }
    }
    x.fillStyle = '#1a1612'; x.fillRect(s0, fy0, 2, H - fy0);
    // behind your basket: a padded wall and more stands (the camera can scroll down here)
    const by0 = Y(L + 4.6);
    x.fillStyle = '#2a2420'; x.fillRect(0, by0, W, H - by0);
    x.fillStyle = '#3a4048'; x.fillRect(0, by0, W, 4); x.fillStyle = '#1d2b5a'; x.fillRect(0, by0 + 4, W, 6);
    x.fillStyle = '#e8b830'; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('光陽学園  KŌYŌ GAKUEN  BASKETBALL', W / 2, by0 + 7);
    for (let row = 0; by0 + 14 + row * 6 < H - 2; row++) {
      const yy = by0 + 14 + row * 6;
      x.fillStyle = row % 2 ? '#4a3a2c' : '#55432f'; x.fillRect(0, yy + 4, W, 2);
      for (let xx = 2; xx < W - 3; xx += 4 + Math.floor(rnd() * 3)) {
        if (rnd() < 0.18) continue;
        x.fillStyle = rnd.pick(['#f4efe4', '#b8232f', '#1d2b5a', '#2f6a4a', '#6a6a72', '#e8b830', '#e6e0d8', '#2a2a30']); x.fillRect(xx, yy + 1, 3, 3);
        x.fillStyle = rnd.pick(['#d29a5e', '#8a5a3a', '#e8d8c0', '#5a4a40', '#c8783a', '#f0ece4']); x.fillRect(xx + 1, yy - 1, 2, 2);
      }
    }

    // ---------------------------------------------------------- a soft varnish sheen
    const g = x.createLinearGradient(0, fy0, W, H); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(0.45, 'rgba(255,240,210,0.10)'); g.addColorStop(0.55, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
    x.fillStyle = g; x.fillRect(0, fy0, s0, H - fy0);
    gym.img = c; gym.W = W; gym.H = H;
    gym.stands = { u0: 16.4, u1: V.U1 };
    return c;
  };

  // ---------------------------------------------------------------- the hoops
  // part: 'base' (stanchion), 'board' (board + back of the rim), 'rim' (front of the rim + net).
  // proj(x, y, z) → buffer pixels. A hoop at the bottom of the screen is seen from behind and faded out.
  gym.drawHoop = function (x, side, part, proj, net, alpha) {
    const P = V.P, hx = C.hoopX[side], bx = C.boardX[side], hy = C.hoopY;
    const baseX = side === 0 ? -1.6 : C.L + 1.6;
    x.save(); x.globalAlpha = alpha;
    if (part === 'base') {
      const b = proj(baseX, hy, 0), top = proj(baseX, hy, 3.6), arm = proj(bx, hy, 3.6);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(Math.round(b.x - 13), Math.round(b.y - 2), 27, 8);
      x.fillStyle = '#1d2b5a'; x.fillRect(Math.round(b.x - 12), Math.round(b.y - 8), 24, 12);
      x.fillStyle = '#2a3c78'; x.fillRect(Math.round(b.x - 12), Math.round(b.y - 8), 24, 3);
      x.fillStyle = '#e8b830'; x.fillRect(Math.round(b.x - 3), Math.round(b.y - 3), 6, 2);
      x.fillStyle = '#3a4048'; x.fillRect(Math.round(top.x - 2), Math.round(top.y), 4, Math.round(b.y - 8 - top.y));
      x.fillStyle = '#5a626c'; x.fillRect(Math.round(top.x - 2), Math.round(top.y), 1, Math.round(b.y - 8 - top.y));
      x.fillStyle = '#3a4048'; x.fillRect(Math.round(top.x - 2), Math.round(Math.min(top.y, arm.y)), 4, Math.max(2, Math.round(Math.abs(arm.y - top.y))));
    } else if (part === 'board') {
      const tl = proj(bx, hy - 1.25, 4.2), br = proj(bx, hy + 1.25, 2.78); // a big board (easier to read on a phone)
      const x0 = Math.round(Math.min(tl.x, br.x)), x1 = Math.round(Math.max(tl.x, br.x)), y0 = Math.round(tl.y), y1 = Math.round(br.y);
      const front = proj(hx, hy, 0).y < proj(bx, hy, 0).y ? false : true; // the board faces you when the hoop is up top
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(x0 + 2, y0 + 2, x1 - x0, y1 - y0);
      x.fillStyle = '#e8eef4'; x.fillRect(x0, y0, x1 - x0, y1 - y0);
      x.fillStyle = front ? 'rgba(170,210,235,0.75)' : 'rgba(120,130,140,0.9)'; x.fillRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
      if (front) {
        x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(x0 + 2, y0 + 2, 3, y1 - y0 - 4); // a glint
        const s0 = proj(bx, hy - 0.4, 3.62), s1 = proj(bx, hy + 0.4, 3.05);
        x.strokeStyle = '#d8323a'; x.lineWidth = 2; x.strokeRect(Math.round(Math.min(s0.x, s1.x)) + 1, Math.round(s0.y) + 1, Math.round(Math.abs(s1.x - s0.x)), Math.round(s1.y - s0.y));
      }
      x.fillStyle = '#20242c'; x.fillRect(x0, y0, x1 - x0, 2); x.fillRect(x0, y1 - 2, x1 - x0, 2); x.fillRect(x0, y0, 2, y1 - y0); x.fillRect(x1 - 2, y0, 2, y1 - y0);
      x.fillStyle = '#b8232f'; x.fillRect(x0, y1, x1 - x0, 2); // the padded bottom edge
      // back half of the rim
      const r = proj(hx, hy, C.rimZ), rx = Math.round(C.rimR * P * 2), ry = Math.max(2, Math.round(rx * 0.5));
      x.strokeStyle = '#b84a10'; x.lineWidth = 1; x.beginPath(); x.ellipse(Math.round(r.x) + 0.5, Math.round(r.y) + 0.5, rx, ry, 0, Math.PI, Math.PI * 2); x.stroke();
      const b0 = proj(bx, hy, C.rimZ); x.fillStyle = '#c84a10'; x.fillRect(Math.round(r.x), Math.round(Math.min(b0.y, r.y - ry)), 1, Math.max(1, Math.round(Math.abs(r.y - ry - b0.y))));
    } else {
      // front of the rim + the net (sways when something goes through)
      const r = proj(hx, hy, C.rimZ), rx = Math.round(C.rimR * P * 2), ry = Math.max(2, Math.round(rx * 0.5));
      const sway = net ? Math.sin(net * 30) * net * 2 : 0, drop = net ? net * 3 : 0;
      const cx = Math.round(r.x), cy = Math.round(r.y);
      x.strokeStyle = 'rgba(255,255,255,0.92)'; x.lineWidth = 1;
      for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(cx + Math.round(k * rx / 2.2) + 0.5, cy + 0.5); x.lineTo(cx + Math.round(k * rx / 4 + sway) + 0.5, cy + 9 + drop + 0.5); x.stroke(); }
      for (const yy of [3, 6]) { x.beginPath(); x.moveTo(cx - Math.round(rx * (0.85 - yy * 0.06)) + sway * yy / 9 + 0.5, cy + yy + drop * yy / 9 + 0.5); x.lineTo(cx + Math.round(rx * (0.85 - yy * 0.06)) + sway * yy / 9 + 0.5, cy + yy + drop * yy / 9 + 0.5); x.stroke(); }
      x.strokeStyle = '#ee6a22'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(cx + 0.5, cy + 0.5, rx, ry, 0, 0, Math.PI); x.stroke();
    }
    x.restore();
  };
})(window.GK);
