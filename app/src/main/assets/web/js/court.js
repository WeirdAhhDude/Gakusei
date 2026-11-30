// Gakusei — the gym: a prerendered Japanese school gym floor (FIBA court, parquet, other sports' lines,
// banners, bleachers) plus the hoops (drawn live: they have height and a net that swishes).
'use strict';
(function (GK) {
  const C = GK.COURT;
  const V = (GK.view = { P: 20, HZ: 0.8, X0: -4, Y0: -5, X1: 32, Y1: 19 }); // px per metre, height factor, world extent of the gym image
  const gym = (GK.gym = {});

  gym.build = function (home, away) {
    const P = V.P, W = (V.X1 - V.X0) * P, H = (V.Y1 - V.Y0) * P;
    const [c, x] = GK.sprites.mk(W, H);
    const X = (m) => Math.round((m - V.X0) * P), Y = (m) => Math.round((m - V.Y0) * P);
    const rnd = GK.seeded(7);

    // ---------------------------------------------------------- walls, banners, bleachers (top), apron (bottom)
    x.fillStyle = '#2b3138'; x.fillRect(0, 0, W, Y(-2.2));
    x.fillStyle = '#353c45'; for (let i = 0; i < W; i += 24) x.fillRect(i, 0, 1, Y(-2.2)); // wall panels
    x.fillStyle = '#20252b'; x.fillRect(0, Y(-2.3), W, 3);
    const banner = (cx, text, bg, fg, w) => {
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(cx - w / 2 + 2, 6, w, 22);
      x.fillStyle = bg; x.fillRect(cx - w / 2, 4, w, 22);
      x.fillStyle = GK.shade(bg, 0.75); x.fillRect(cx - w / 2, 24, w, 2);
      x.fillStyle = fg; x.font = 'bold 15px "Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, cx, 15);
    };
    banner(X(6), '必勝', '#f4efe4', '#b8232f', 60);
    banner(X(14), home.jp + ' バスケットボール部', home.trim, '#ffffff', 220);
    banner(X(22), '一致団結', '#f4efe4', '#1d2b5a', 76);
    banner(X(-1.5), '闘魂', '#1d2b5a', '#e8b830', 44);
    banner(X(29.5), '全力', '#b8232f', '#ffffff', 44);
    // bleachers with a crowd (tiny pixel people)
    const by0 = Y(-2.2), by1 = Y(-0.5);
    for (let r = 0; r < 6; r++) {
      const yy = by0 + 3 + r * Math.floor((by1 - by0 - 4) / 6);
      x.fillStyle = r % 2 ? '#4a3a2c' : '#55432f'; x.fillRect(0, yy + 3, W, 3);
      for (let i = 2; i < W - 2; i += 4 + Math.floor(rnd() * 3)) {
        if (rnd() < 0.18) continue;
        const shirt = rnd.pick(['#f4efe4', '#b8232f', '#1d2b5a', '#2f6a4a', '#6a6a72', '#e8b830', '#e6e0d8', '#2a2a30']);
        x.fillStyle = shirt; x.fillRect(i, yy + 1, 3, 3);
        x.fillStyle = rnd.pick(['#e8b58e', '#d8a070', '#f0c8a0']); x.fillRect(i + 1, yy - 1, 2, 2);
        x.fillStyle = rnd.pick(['#1c1a1e', '#2a221c', '#4a3020', '#1c1a1e']); x.fillRect(i + 1, yy - 2, 2, 1);
      }
    }
    // ---------------------------------------------------------- the floor: honey maple parquet with a varnish sheen
    const fy0 = Y(-0.5), fy1 = H;
    for (let yy = fy0; yy < fy1; yy += 3) {
      let xx = -Math.floor(rnd() * 40);
      while (xx < W) {
        const len = 28 + Math.floor(rnd() * 46);
        const tone = 0.92 + rnd() * 0.14;
        x.fillStyle = GK.shade('#d29a5e', tone); x.fillRect(xx, yy, len, 3);
        x.fillStyle = GK.shade('#d29a5e', tone * 1.04); x.fillRect(xx, yy, len, 1);
        x.fillStyle = 'rgba(90,50,20,0.35)'; x.fillRect(xx, yy, 1, 3);
        xx += len;
      }
      x.fillStyle = 'rgba(80,45,18,0.22)'; x.fillRect(0, yy + 2, W, 1);
    }
    // grain speckle
    for (let i = 0; i < W * H / 60; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(120,70,30,0.12)' : 'rgba(255,235,200,0.08)'; x.fillRect(Math.floor(rnd() * W), fy0 + Math.floor(rnd() * (fy1 - fy0)), 2, 1); }
    // out-of-bounds apron: a slightly darker stain
    x.fillStyle = 'rgba(70,35,10,0.22)';
    x.fillRect(0, fy0, W, Y(0) - fy0); x.fillRect(0, Y(C.W), W, H - Y(C.W)); x.fillRect(0, Y(0), X(0), Y(C.W) - Y(0)); x.fillRect(X(C.L), Y(0), W - X(C.L), Y(C.W) - Y(0));

    // ---------------------------------------------------------- other sports' lines (every Japanese school gym has them)
    const rectLine = (x0, y0, x1, y1, col) => { x.strokeStyle = col; x.lineWidth = 1; x.strokeRect(X(x0) + 0.5, Y(y0) + 0.5, X(x1) - X(x0), Y(y1) - Y(y0)); };
    rectLine(5, 3, 23, 12, 'rgba(235,200,40,0.55)');       // volleyball
    x.fillStyle = 'rgba(235,200,40,0.55)'; x.fillRect(X(14), Y(3), 1, Y(12) - Y(3)); x.fillRect(X(11), Y(3), 1, Y(12) - Y(3)); x.fillRect(X(17), Y(3), 1, Y(12) - Y(3));
    rectLine(1.2, 1.5, 14.6, 7.6, 'rgba(60,170,110,0.45)'); // badminton
    rectLine(13.4, 7.4, 26.8, 13.5, 'rgba(60,170,110,0.45)');
    rectLine(2.4, 2.2, 13.4, 6.8, 'rgba(70,120,210,0.35)'); // another one, blue

    // ---------------------------------------------------------- the basketball court
    const paint = home.paint;
    const line = 'rgba(255,255,255,0.95)';
    x.strokeStyle = line; x.lineWidth = 1;
    const arc = (cx, cy, r, a0, a1, dashed) => { x.beginPath(); if (dashed) x.setLineDash([3, 3]); x.arc(X(cx) + 0.5, Y(cy) + 0.5, r * P, a0, a1); x.stroke(); x.setLineDash([]); };
    for (const side of [0, 1]) {
      const dir = side === 0 ? 1 : -1, bx = side === 0 ? 0 : C.L, hx = C.hoopX[side];
      // the key (painted)
      const kx0 = side === 0 ? 0 : C.L - C.keyLen;
      x.fillStyle = paint; x.fillRect(X(kx0), Y(C.hoopY - C.keyW / 2), X(kx0 + C.keyLen) - X(kx0), Y(C.hoopY + C.keyW / 2) - Y(C.hoopY - C.keyW / 2));
      x.strokeRect(X(kx0) + 0.5, Y(C.hoopY - C.keyW / 2) + 0.5, X(kx0 + C.keyLen) - X(kx0), Y(C.hoopY + C.keyW / 2) - Y(C.hoopY - C.keyW / 2));
      // lane space marks
      [1.75, 2.6, 3.45, 4.3].forEach((d) => { const mx = X(bx + dir * d); x.fillStyle = line; x.fillRect(mx, Y(C.hoopY - C.keyW / 2) - 2, 1, 2); x.fillRect(mx, Y(C.hoopY + C.keyW / 2) + 1, 1, 2); });
      // free-throw circle: solid outside the key, dashed inside
      const ftx = bx + dir * C.keyLen;
      arc(ftx, C.hoopY, C.ftR, side === 0 ? -Math.PI / 2 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI * 1.5, false);
      arc(ftx, C.hoopY, C.ftR, side === 0 ? Math.PI / 2 : -Math.PI / 2, side === 0 ? Math.PI * 1.5 : Math.PI / 2, true);
      // restricted area
      arc(hx, C.hoopY, C.restricted, side === 0 ? -Math.PI / 2 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI * 1.5, false);
      // three-point line: corners + arc
      const ang = Math.asin((C.hoopY - C.cornerY) / C.three), cornerX = hx + dir * Math.cos(ang) * C.three;
      x.fillStyle = line;
      x.fillRect(Math.min(X(bx), X(cornerX)), Y(C.cornerY), Math.abs(X(cornerX) - X(bx)), 1);
      x.fillRect(Math.min(X(bx), X(cornerX)), Y(C.W - C.cornerY), Math.abs(X(cornerX) - X(bx)), 1);
      if (side === 0) arc(hx, C.hoopY, C.three, -ang, ang, false); else arc(hx, C.hoopY, C.three, Math.PI - ang, Math.PI + ang, false);
      // the backboard's floor shadow line
      x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(X(C.boardX[side]) - 1, Y(C.hoopY - 0.9), 3, Y(C.hoopY + 0.9) - Y(C.hoopY - 0.9));
    }
    // boundary, centre line and circle with the school crest
    x.strokeStyle = line; x.strokeRect(X(0) + 0.5, Y(0) + 0.5, X(C.L) - X(0), Y(C.W) - Y(0));
    x.fillStyle = line; x.fillRect(X(C.L / 2), Y(0), 1, Y(C.W) - Y(0));
    x.fillStyle = paint; x.beginPath(); x.arc(X(C.L / 2) + 0.5, Y(C.hoopY) + 0.5, C.centerR * P, 0, Math.PI * 2); x.fill();
    arc(C.L / 2, C.hoopY, C.centerR, 0, Math.PI * 2, false);
    x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = 'bold 26px "Hiragino Mincho ProN","Noto Serif JP","Yu Mincho",serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(home.jp[0], X(C.L / 2) + 1, Y(C.hoopY) + 1);
    // bench areas & coaching box ticks on the near sideline
    x.fillStyle = line; [5.0, 8.0, 20.0, 23.0].forEach((m) => x.fillRect(X(m), Y(C.W), 1, 8));
    // team benches + scorer's table on the near side
    const bench = (x0, x1) => { x.fillStyle = '#3a3f48'; x.fillRect(X(x0), Y(15.9), X(x1) - X(x0), 7); x.fillStyle = '#5a606a'; x.fillRect(X(x0), Y(15.9), X(x1) - X(x0), 2); };
    bench(2.5, 8.5); bench(19.5, 25.5);
    x.fillStyle = '#20242c'; x.fillRect(X(11.6), Y(15.8), X(16.4) - X(11.6), 12); x.fillStyle = '#e8b830'; x.font = 'bold 8px monospace'; x.fillText('SCORER  得点', X(14), Y(15.8) + 7);
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.font = 'bold 10px monospace'; x.fillText(home.short + ' BENCH', X(5.5), Y(17.2)); x.fillText(away.short + ' BENCH', X(22.5), Y(17.2));
    // a soft varnish sheen and vignette
    const g = x.createLinearGradient(0, fy0, W, H); g.addColorStop(0, 'rgba(255,240,210,0.0)'); g.addColorStop(0.45, 'rgba(255,240,210,0.10)'); g.addColorStop(0.55, 'rgba(255,240,210,0.0)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
    x.fillStyle = g; x.fillRect(0, fy0, W, H - fy0);
    gym.img = c; gym.W = W; gym.H = H;
    return c;
  };

  // ---------------------------------------------------------------- the hoops (stanchion, board, rim, net)
  // project world → buffer pixels with the game's camera
  gym.drawHoop = function (x, side, proj, net) {
    const P = V.P, HZ = V.HZ;
    const hx = C.hoopX[side], bx = C.boardX[side], dir = side === 0 ? 1 : -1;
    const base = proj(side === 0 ? -1.5 : C.L + 1.5, C.hoopY, 0);
    // padded base behind the baseline
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(Math.round(base.x - 13), Math.round(base.y - 4), 28, 10);
    x.fillStyle = '#1d2b5a'; x.fillRect(Math.round(base.x - 12), Math.round(base.y - 10), 24, 14);
    x.fillStyle = '#2a3c78'; x.fillRect(Math.round(base.x - 12), Math.round(base.y - 10), 24, 3);
    x.fillStyle = '#e8b830'; x.fillRect(Math.round(base.x - 3), Math.round(base.y - 5), 6, 2);
    // the pole and the arm to the board
    const top = proj(side === 0 ? -1.5 : C.L + 1.5, C.hoopY, 3.7), armEnd = proj(bx - dir * 0.05, C.hoopY, 3.7);
    x.fillStyle = '#3a4048'; x.fillRect(Math.round(top.x - 2), Math.round(top.y), 4, Math.round(base.y - 10 - top.y));
    x.fillStyle = '#5a626c'; x.fillRect(Math.round(top.x - 2), Math.round(top.y), 1, Math.round(base.y - 10 - top.y));
    x.fillStyle = '#3a4048'; x.fillRect(Math.round(Math.min(top.x, armEnd.x)), Math.round(top.y), Math.round(Math.abs(armEnd.x - top.x)), 3);
    // backboard: 1.8 m wide, seen edge-on from the sideline, so it reads as a tall slim board
    const tl = proj(bx, C.hoopY - 0.9, 3.95), br = proj(bx, C.hoopY + 0.9, 2.9);
    const bw = 4, bxp = Math.round(tl.x - (side === 0 ? bw : 0)), byT = Math.round(tl.y), byB = Math.round(br.y);
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(bxp + dir * 2, byT + 2, bw, byB - byT);
    x.fillStyle = '#eef2f6'; x.fillRect(bxp, byT, bw, byB - byT);
    x.fillStyle = 'rgba(190,220,240,0.55)'; x.fillRect(bxp + 1, byT + 1, bw - 2, byB - byT - 2); // glass
    const sq0 = proj(bx, C.hoopY - 0.3, 3.5), sq1 = proj(bx, C.hoopY + 0.3, 3.05);
    x.fillStyle = '#c8232f'; x.fillRect(bxp + 1, Math.round(sq0.y), bw - 2, 1); x.fillRect(bxp + 1, Math.round(sq1.y), bw - 2, 1);
    x.fillStyle = '#20242c'; x.fillRect(bxp, byT, bw, 1); x.fillRect(bxp, byB - 1, bw, 1); x.fillRect(bxp + (side === 0 ? 0 : bw - 1), byT, 1, byB - byT);
    const b0 = proj(bx, C.hoopY, 3.05);
    // rim + net
    const r = proj(hx, C.hoopY, C.rimZ), rx = C.rimR * P;
    const sway = net ? Math.sin(net * 30) * net * 3 : 0, drop = net ? net * 3 : 0;
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1;
    for (let k = -2; k <= 2; k++) {
      x.beginPath(); x.moveTo(Math.round(r.x + k * rx / 2.2) + 0.5, Math.round(r.y) + 0.5);
      x.lineTo(Math.round(r.x + k * rx / 4 + sway) + 0.5, Math.round(r.y + 8 + drop) + 0.5); x.stroke();
    }
    x.beginPath(); x.moveTo(Math.round(r.x - rx * 0.6 + sway) + 0.5, Math.round(r.y + 4 + drop / 2) + 0.5); x.lineTo(Math.round(r.x + rx * 0.6 + sway) + 0.5, Math.round(r.y + 4 + drop / 2) + 0.5); x.stroke();
    x.strokeStyle = '#e8641e'; x.lineWidth = 1.2;
    x.beginPath(); x.ellipse(r.x, r.y, rx, rx * 0.42, 0, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = '#b84a10'; x.beginPath(); x.ellipse(r.x, r.y + 0.6, rx, rx * 0.42, 0, 0.2, Math.PI - 0.2); x.stroke();
    // bracket from rim to board
    x.fillStyle = '#c84a10'; x.fillRect(Math.round(Math.min(r.x + dir * -rx, b0.x)), Math.round(r.y), Math.round(Math.abs(b0.x - (r.x - dir * rx))) || 1, 1);
  };
})(window.GK);
