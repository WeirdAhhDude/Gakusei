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
  S.HAIR = ['short', 'spiky', 'neat', 'buzz', 'long', 'bowl', 'mohawk', 'bun', 'fluffy', 'up', 'shaggy', 'slick', 'ponytail', 'twintails', 'bob', 'hime', 'wavy', 'side', 'braid', 'odango', 'pixie', 'halfup'];
  S.HAIR_NAMES = { short: 'Short', spiky: 'Spiky', neat: 'Side part', buzz: 'Buzz cut', long: 'Long', bowl: 'Bowl', mohawk: 'Mohawk', bun: 'Bun', fluffy: 'Fluffy (Hinata)', up: 'Spiked up (Gojo)', shaggy: 'Shaggy bangs (Kaneki)', slick: 'Slicked back', ponytail: 'Ponytail', twintails: 'Twintails', bob: 'Bob', hime: 'Hime cut', wavy: 'Long wavy', side: 'Side ponytail', braid: 'Braid', odango: 'Twin buns', pixie: 'Pixie cut', halfup: 'Half-up' };
  const HBASE = { fluffy: 'spiky', up: 'spiky', shaggy: 'short', ponytail: 'neat', twintails: 'short', bob: 'bowl', hime: 'long', wavy: 'long', side: 'neat', braid: 'neat', odango: 'short', pixie: 'short', halfup: 'long' };
  function head(L, view) {
    const key = 'h|' + L.key + '|' + view;
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(HW, HH);
    const skin = L.skin, skD = sh(skin, 0.82), skO = sh(skin, 0.5);
    const hair = L.hair, hL = sh(hair, 1.35), hD = sh(hair, 0.68), hO = sh(hair, 0.45), eye = L.eye || '#2a1c14';
    const st0 = L.hairStyle || 'short', st = HBASE[st0] || st0, side = view === 'side', back = view === 'back';
    const T = 11;
    const face = [[T, 6, 12], [T + 1, 5, 13], [T + 2, 5, 13], [T + 3, 5, 13], [T + 4, 5, 13], [T + 5, 5, 13], [T + 6, 5, 13], [T + 7, 5, 13], [T + 8, 6, 12], [T + 9, 7, 11]];
    blob(x, face, skin, skO);
    px(x, 12, T + 2, 1, 6, skD); px(x, 7, T + 9, 4, 1, skD); // shading
    const H = (rows) => blob(x, rows, hair, hO);
    let top = T - 1;
    // the anime styles: a base cut plus a few extra rows per view
    const extra = (v) => {
      switch (st0) {
        case 'fluffy':
          if (v === 'front') { H([[T - 4, 5, 5], [T - 4, 9, 9], [T - 4, 13, 13], [T - 3, 4, 14], [T - 2, 3, 15], [T - 1, 3, 15], [T, 3, 15], [T + 1, 3, 4], [T + 1, 14, 15], [T + 2, 3, 4], [T + 2, 14, 15]]); px(x, 2, T - 1, 1, 2, hair); px(x, 16, T - 1, 1, 2, hair); px(x, 6, T + 3, 1, 1, hair); px(x, 9, T + 3, 1, 1, hair); px(x, 12, T + 3, 1, 1, hair); px(x, 6, T - 2, 4, 1, hL); }
          else if (v === 'back') { H([[T - 4, 6, 6], [T - 4, 10, 10], [T - 4, 13, 13], [T - 3, 4, 14], [T - 2, 3, 15], [T - 1, 3, 15], [T + 0, 3, 15], [T + 1, 3, 15], [T + 2, 3, 15], [T + 3, 3, 15], [T + 4, 3, 15], [T + 5, 4, 14], [T + 6, 5, 13]]); px(x, 6, T - 2, 5, 1, hL); }
          else { H([[T - 4, 8, 8], [T - 4, 12, 12], [T - 3, 6, 14], [T - 2, 5, 15], [T - 1, 5, 15], [T, 5, 15], [T + 1, 4, 15], [T + 2, 10, 15], [T + 3, 10, 15], [T + 4, 10, 15], [T + 5, 10, 15], [T + 6, 11, 14]]); px(x, 4, T + 2, 3, 1, hair); px(x, 7, T - 2, 4, 1, hL); }
          top = T - 4; break;
        case 'up':
          if (v === 'side') { H([[T - 6, 8, 8], [T - 6, 12, 12], [T - 5, 7, 8], [T - 5, 11, 13], [T - 4, 6, 14], [T - 3, 6, 14], [T - 2, 5, 13], [T - 1, 5, 13], [T, 5, 13], [T + 1, 6, 13]]); px(x, 9, T - 4, 1, 3, hD); px(x, 12, T - 3, 1, 3, hD); }
          else { H([[T - 6, 5, 5], [T - 6, 9, 9], [T - 6, 13, 13], [T - 5, 5, 6], [T - 5, 8, 10], [T - 5, 12, 13], [T - 4, 4, 14], [T - 3, 4, 14], [T - 2, 5, 13], [T - 1, 5, 13], [T, 5, 13], [T + 1, 5, 13]].concat(v === 'back' ? [[T + 2, 5, 13], [T + 3, 5, 13], [T + 4, 5, 13], [T + 5, 5, 13], [T + 6, 5, 13]] : [])); px(x, 7, T - 4, 1, 3, hD); px(x, 11, T - 4, 1, 3, hD); px(x, 9, T - 3, 1, 3, hD); }
          if (v === 'front') { px(x, 6, T - 4, 1, 2, hL); px(x, 10, T - 4, 1, 2, hL); px(x, 8, T + 2, 1, 2, hair); px(x, 11, T + 2, 1, 1, hair); px(x, 5, T + 2, 1, 1, hair); px(x, 13, T + 2, 1, 1, hair); }
          top = T - 6; break;
        case 'shaggy':
          if (v === 'front') { H([[T - 2, 6, 12], [T - 1, 4, 14], [T, 4, 14], [T + 1, 4, 14], [T + 2, 4, 14], [T + 3, 4, 8], [T + 3, 11, 14], [T + 4, 4, 5], [T + 4, 13, 14], [T + 5, 4, 4], [T + 5, 14, 14]]); px(x, 8, T + 4, 1, 1, hair); px(x, 7, T, 3, 1, hL); }
          else if (v === 'back') { H([[T - 2, 6, 12], [T - 1, 4, 14], [T + 0, 4, 14], [T + 1, 4, 14], [T + 2, 4, 14], [T + 3, 4, 14], [T + 4, 4, 14], [T + 5, 4, 14], [T + 6, 4, 14], [T + 7, 5, 13], [T + 8, 6, 12]]); px(x, 7, T - 1, 3, 1, hL); px(x, 6, T + 3, 1, 3, hD); px(x, 11, T + 4, 1, 3, hD); }
          else { H([[T - 2, 7, 12], [T - 1, 5, 14], [T, 5, 14], [T + 1, 4, 14], [T + 2, 4, 14], [T + 3, 4, 6], [T + 3, 10, 14], [T + 4, 4, 5], [T + 4, 10, 14], [T + 5, 10, 14], [T + 6, 10, 14], [T + 7, 10, 14], [T + 8, 11, 13]]); px(x, 7, T - 1, 3, 1, hL); }
          top = T - 2; break;
        case 'ponytail':
          if (v === 'front') { H([[T + 2, 14, 15], [T + 3, 14, 15], [T + 4, 14, 15], [T + 5, 15, 15]]); px(x, 14, T + 1, 2, 1, L.band || '#d84a5a'); }
          else if (v === 'back') { H([[T + 4, 8, 10], [T + 5, 8, 10], [T + 6, 8, 10], [T + 7, 8, 10], [T + 8, 9, 10], [T + 9, 9, 10], [T + 10, 9, 9]]); px(x, 8, T + 3, 3, 1, L.band || '#d84a5a'); }
          else { H([[T + 2, 13, 15], [T + 3, 14, 16], [T + 4, 14, 16], [T + 5, 15, 17], [T + 6, 15, 17], [T + 7, 16, 17], [T + 8, 16, 16]]); px(x, 13, T + 1, 2, 1, L.band || '#d84a5a'); }
          break;
        case 'twintails': {
          const tie = L.band || '#d84a5a';
          if (v === 'side') { H([[T + 1, 12, 14], [T + 2, 12, 15], [T + 3, 13, 15], [T + 4, 13, 15], [T + 5, 13, 15], [T + 6, 14, 15], [T + 7, 14, 15], [T + 8, 14, 14]]); px(x, 12, T + 1, 2, 1, tie); }
          else { for (const [a, b] of [[1, 3], [15, 17]]) { H([[T, a + 1, b], [T + 1, a, b], [T + 2, a, b], [T + 3, a, b], [T + 4, a, b], [T + 5, a, b], [T + 6, a, b], [T + 7, a, b - 1], [T + 8, a + 1, b - 1], [T + 9, a + 1, b - 1]]); px(x, a + (a < 9 ? 1 : 0), T, 2, 1, tie); } }
          break;
        }
        case 'bob':
          if (v === 'front') H([[T + 2, 4, 14], [T + 3, 4, 6], [T + 3, 12, 14], [T + 4, 4, 5], [T + 4, 13, 14], [T + 5, 4, 5], [T + 5, 13, 14], [T + 6, 4, 5], [T + 6, 13, 14], [T + 7, 4, 6], [T + 7, 12, 14]]);
          else if (v === 'back') H([[T + 6, 4, 14], [T + 7, 4, 14], [T + 8, 5, 13]]);
          else H([[T + 3, 10, 14], [T + 4, 10, 14], [T + 5, 10, 14], [T + 6, 10, 14], [T + 7, 11, 14], [T + 2, 4, 7]]);
          break;
        case 'wavy': { // long and wavy: a rippled outline down past the shoulders
          const wv = (y) => ((y + 1) % 3 === 0 ? 1 : 0);
          if (v === 'front') { for (let y = T + 3; y <= T + 12; y++) { px(x, 3 - wv(y), y, 2 + wv(y), 1, hair); px(x, 14, y, 2 + wv(y), 1, hair); } px(x, 2, T + 6, 1, 4, hO); px(x, 16, T + 6, 1, 4, hO); px(x, 4, T + 3, 1, 1, hL); px(x, 14, T + 5, 1, 1, hL); }
          else if (v === 'back') { H([[T + 7, 4, 14], [T + 8, 4, 14], [T + 9, 3, 15], [T + 10, 3, 15], [T + 11, 4, 14], [T + 12, 5, 7], [T + 12, 9, 10], [T + 12, 12, 13]]); px(x, 7, T + 5, 1, 4, hD); px(x, 11, T + 6, 1, 4, hD); }
          else { H([[T + 7, 10, 14], [T + 8, 10, 15], [T + 9, 11, 15], [T + 10, 11, 14], [T + 11, 12, 14]]); }
          break;
        }
        case 'side': { const tie = L.band || '#e86a8a'; // a ponytail over one shoulder
          if (v === 'front') { H([[T + 1, 14, 15], [T + 2, 14, 16], [T + 3, 14, 16], [T + 4, 15, 16], [T + 5, 15, 16], [T + 6, 15, 16], [T + 7, 15, 16], [T + 8, 15, 15]]); px(x, 14, T + 1, 2, 1, tie); }
          else if (v === 'back') { H([[T + 2, 3, 5], [T + 3, 3, 4], [T + 4, 2, 4], [T + 5, 2, 4], [T + 6, 2, 3], [T + 7, 2, 3], [T + 8, 2, 2]]); px(x, 4, T + 1, 2, 1, tie); }
          else { H([[T + 1, 12, 14], [T + 2, 13, 15], [T + 3, 13, 15], [T + 4, 14, 15], [T + 5, 14, 15]]); px(x, 12, T + 1, 2, 1, tie); }
          break;
        }
        case 'braid': { // one long braid
          const bc = (y, X0) => { px(x, X0, y, 2, 1, (y % 2) ? hair : hD); };
          if (v === 'front') { for (let y = T + 4; y <= T + 11; y++) bc(y, 14); px(x, 14, T + 12, 2, 1, L.band || '#e86a8a'); }
          else if (v === 'back') { for (let y = T + 6; y <= T + 13; y++) bc(y, 8); px(x, 8, T + 14, 2, 1, L.band || '#e86a8a'); }
          else { for (let y = T + 4; y <= T + 11; y++) bc(y, 13); }
          break;
        }
        case 'odango': { // two buns on top
          const bn = (a) => H([[T - 3, a + 1, a + 2], [T - 2, a, a + 3], [T - 1, a, a + 3]]);
          if (v === 'side') bn(10); else { bn(4); bn(11); }
          px(x, 5, T - 3, 1, 1, hL); px(x, 12, T - 3, 1, 1, hL); top = T - 3;
          break;
        }
        case 'pixie': // short and feathery, a long side fringe
          if (v === 'front') { px(x, 5, T + 2, 4, 1, hair); px(x, 5, T + 3, 2, 1, hair); px(x, 13, T + 2, 1, 2, hair); px(x, 6, T, 3, 1, hL); }
          else if (v === 'side') px(x, 5, T + 2, 3, 1, hair);
          break;
        case 'halfup': { const tie = L.band || '#e86a8a'; // long hair, the top half tied back
          if (v === 'back') { H([[T - 1, 8, 10], [T, 7, 11]]); px(x, 8, T + 1, 3, 1, tie); H([[T + 2, 8, 10], [T + 3, 8, 10], [T + 4, 9, 9]]); }
          else if (v === 'side') { H([[T - 1, 12, 14], [T, 13, 15]]); px(x, 12, T + 1, 2, 1, tie); }
          else px(x, 8, T - 1, 3, 1, hL);
          break;
        }
        case 'hime':
          if (v === 'front') { H([[T + 2, 5, 13], [T + 3, 5, 13]]); px(x, 9, T + 3, 1, 1, hD); }
          else if (v === 'back') H([[T + 6, 4, 14], [T + 7, 4, 14], [T + 8, 4, 14], [T + 9, 4, 14], [T + 10, 5, 13]]);
          else H([[T + 2, 4, 7], [T + 3, 4, 6], [T + 7, 10, 14], [T + 8, 10, 14], [T + 9, 11, 14], [T + 10, 11, 13]]);
          break;
      }
    };
    // glasses: thin dark frames, a light lens tint (the eyes stay readable)
    const specs = (v) => {
      if (!L.glasses) return;
      const fr = L.glasses === true ? '#1a1a22' : L.glasses;
      if (v === 'front') { px(x, 6, T + 3, 3, 1, fr); px(x, 10, T + 3, 3, 1, fr); px(x, 6, T + 6, 3, 1, fr); px(x, 10, T + 6, 3, 1, fr); px(x, 5, T + 4, 1, 2, fr); px(x, 9, T + 4, 1, 1, fr); px(x, 13, T + 4, 1, 2, fr); px(x, 8, T + 4, 1, 1, 'rgba(220,240,255,0.7)'); px(x, 12, T + 4, 1, 1, 'rgba(220,240,255,0.7)'); }
      else if (v === 'side') { px(x, 5, T + 3, 3, 1, fr); px(x, 5, T + 6, 3, 1, fr); px(x, 4, T + 4, 1, 2, fr); px(x, 7, T + 4, 4, 1, fr); }
      else { px(x, 5, T + 4, 1, 1, fr); px(x, 13, T + 4, 1, 1, fr); }
    };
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
      extra('back');
      if (L.band && st0 !== 'ponytail' && st0 !== 'twintails') { px(x, 5, T + 1, 9, 1, L.band); px(x, 5, T + 2, 9, 1, sh(L.band, 0.72)); px(x, 9, T + 3, 1, 3, L.band); px(x, 10, T + 3, 1, 2, sh(L.band, 0.72)); }
      specs('back');
      c._top = top; cache.set(key, c); return c;
    }
    if (side) {
      // facing left: nose, one eye, an ear; the hair sits back
      px(x, 4, T + 5, 1, 2, skin); px(x, 4, T + 7, 1, 1, skO); px(x, 3, T + 5, 1, 2, skO);
      px(x, 6, T + 4, 1, 2, '#1a1418'); px(x, 6, T + 5, 1, 1, eye);
      px(x, 5, T + 8, 2, 1, sh(skin, 0.62));
      if (L.fem) { px(x, 5, T + 3, 2, 1, '#1a1418'); px(x, 5, T + 8, 1, 1, '#d8707a'); px(x, 7, T + 6, 1, 1, 'rgba(240,120,130,0.4)'); }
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
        if (st !== 'bowl' && st !== 'slick') px(x, 5, T + 2, 2, 1, hair); // fringe
      }
      extra('side');
      if (L.band && st0 !== 'ponytail' && st0 !== 'twintails') { px(x, 5, T + 1, 9, 1, L.band); px(x, 13, T + 2, 2, 3, L.band); }
      specs('side');
      c._top = top; cache.set(key, c); return c;
    }
    // ---- front
    px(x, 4, T + 4, 1, 2, skD); px(x, 14, T + 4, 1, 2, skD);                 // ears
    px(x, 7, T + 4, 1, 2, '#1a1418'); px(x, 11, T + 4, 1, 2, '#1a1418');   // eyes (iris in the eye colour)
    px(x, 7, T + 5, 1, 1, eye); px(x, 11, T + 5, 1, 1, eye);
    px(x, 9, T + 6, 1, 1, skD);                                              // nose
    px(x, 8, T + 8, 3, 1, sh(skin, 0.62));                                   // mouth
    if (L.fem) { // softer: lashes, a lighter eye shine, a touch of blush and colour on the lips
      px(x, 6, T + 3, 2, 1, '#1a1418'); px(x, 11, T + 3, 2, 1, '#1a1418'); px(x, 6, T + 4, 1, 1, '#1a1418'); px(x, 12, T + 4, 1, 1, '#1a1418');
      px(x, 7, T + 4, 1, 1, 'rgba(255,255,255,0.55)'); px(x, 11, T + 4, 1, 1, 'rgba(255,255,255,0.55)');
      px(x, 6, T + 6, 1, 1, 'rgba(240,120,130,0.45)'); px(x, 12, T + 6, 1, 1, 'rgba(240,120,130,0.45)');
      px(x, 8, T + 8, 3, 1, sh(skin, 0.7)); px(x, 9, T + 8, 1, 1, '#d8707a');
    }
    const brows = () => { if (L.fem) { px(x, 6, T + 2, 2, 1, hD); px(x, 11, T + 2, 2, 1, hD); } else { px(x, 6, T + 3, 2, 1, hD); px(x, 11, T + 3, 2, 1, hD); } };
    switch (st) {
      case 'buzz': px(x, 6, T, 7, 1, hD); px(x, 5, T + 1, 9, 1, hD); px(x, 5, T + 2, 1, 1, hD); px(x, 13, T + 2, 1, 1, hD); brows(); break;
      case 'mohawk': H([[T - 3, 8, 10], [T - 2, 8, 10], [T - 1, 8, 10], [T, 8, 10], [T + 1, 8, 10]]); px(x, 5, T + 1, 1, 2, hD); px(x, 13, T + 1, 1, 2, hD); brows(); top = T - 3; break;
      case 'bowl': H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 13], [T + 3, 5, 13]]); px(x, 7, T, 4, 1, hL); break;
      case 'neat': H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 10], [T + 3, 5, 5], [T + 3, 13, 13]]); px(x, 10, T - 1, 1, 2, hD); px(x, 6, T, 3, 1, hL); px(x, 11, T + 3, 2, 1, hD); break;
      case 'long': H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 4, 14], [T + 2, 4, 8], [T + 2, 11, 14]]); for (let y = T + 3; y <= T + 9; y++) { px(x, 4, y, 2, 1, hair); px(x, 13, y, 2, 1, hair); } px(x, 3, T + 3, 1, 7, hO); px(x, 15, T + 3, 1, 7, hO); px(x, 7, T, 4, 1, hL); brows(); break;
      case 'spiky': H([[T - 3, 6, 6], [T - 3, 9, 9], [T - 3, 12, 12], [T - 2, 6, 12], [T - 1, 5, 13], [T, 5, 13], [T + 1, 5, 13]]); px(x, 5, T + 2, 1, 2, hair); px(x, 7, T + 2, 1, 1, hair); px(x, 10, T + 2, 1, 1, hair); px(x, 13, T + 2, 1, 2, hair); px(x, 7, T - 1, 3, 1, hL); top = T - 3; brows(); break;
      case 'bun': H([[T - 3, 8, 10], [T - 2, 8, 10], [T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 7], [T + 2, 12, 13]]); px(x, 7, T, 4, 1, hL); top = T - 3; brows(); break;
      case 'slick': H([[T - 2, 7, 11], [T - 1, 5, 13], [T, 5, 13], [T + 1, 5, 6], [T + 1, 12, 13]]); px(x, 6, T - 1, 1, 2, hL); px(x, 9, T - 2, 1, 2, hL); px(x, 12, T - 1, 1, 2, hL); px(x, 9, T + 1, 1, 2, hair); brows(); top = T - 2; break;
      default: H([[T - 1, 6, 12], [T, 5, 13], [T + 1, 5, 13], [T + 2, 5, 8], [T + 2, 11, 13], [T + 3, 5, 5], [T + 3, 13, 13]]); px(x, 7, T - 1, 3, 1, hL); brows();
    }
    extra('front');
    if (L.band && st0 !== 'ponytail' && st0 !== 'twintails') { px(x, 5, T + 1, 9, 1, L.band); px(x, 5, T + 2, 9, 1, sh(L.band, 0.72)); }
    specs('front');
    c._top = top; cache.set(key, c); return c;
  }

  // ---------------------------------------------------------------- the jersey (cached per team look & view)
  // school uniforms: a black gakuran (stand collar, gold buttons) or a black sailor top (white collar stripes, red scarf)
  const UNI = '#1d2029', UNI_D = '#14161d', UNI_O = '#08090c', UNI_L = '#2a2f3c';
  function torsoUni(L, view, h) {
    const kind = L.outfit, key = 'u|' + [kind, L.skin, view, h, L.open ? L.shirt || '#c8202c' : ''].join('|');
    let c = cache.get(key); if (c) return c;
    let x; [c, x] = mk(16, h + 2);
    if (view === 'side') {
      blob(x, Array.from({ length: h }, (_, i) => [i + 1, 5, 10]), UNI, UNI_O);
      px(x, 9, 2, 2, h - 1, UNI_D);
      if (kind === 'sailor') { px(x, 8, 1, 3, 4, '#e8e8ee'); px(x, 8, 2, 2, 2, UNI); px(x, 5, 3, 2, 2, '#d83a3a'); }
      else { px(x, 5, 1, 3, 2, UNI_O); px(x, 5, 1, 3, 1, '#d8d8e0'); px(x, 5, 4, 1, 1, '#e8c060'); px(x, 5, 7, 1, 1, '#e8c060'); }
      cache.set(key, c); return c;
    }
    const rows = []; for (let i = 1; i <= h; i++) rows.push(kind === 'sailor' && i > h * 0.5 && i < h * 0.82 ? [i, 3, 12] : [i, 2, 13]); // the sailor top nips in at the waist
    blob(x, rows, UNI, UNI_O);
    px(x, 11, 2, 2, h - 1, UNI_D); px(x, 3, 2, 1, h - 2, UNI_L);
    if (kind === 'sailor') {
      if (view === 'front') {
        px(x, 6, 1, 4, 3, L.skin); px(x, 7, 4, 2, 1, L.skin);             // the V neckline
        px(x, 4, 1, 2, 1, '#e8e8ee'); px(x, 10, 1, 2, 1, '#e8e8ee'); px(x, 5, 2, 1, 2, '#e8e8ee'); px(x, 10, 2, 1, 2, '#e8e8ee'); px(x, 6, 4, 1, 1, '#e8e8ee'); px(x, 9, 4, 1, 1, '#e8e8ee');
        px(x, 7, 5, 2, 2, '#d83a3a'); px(x, 6, 7, 1, 1, '#d83a3a'); px(x, 9, 7, 1, 1, '#d83a3a'); // the scarf
      } else { blob(x, [[1, 3, 12], [2, 3, 12], [3, 3, 12], [4, 3, 12]], UNI, '#e8e8ee'); px(x, 4, 4, 8, 1, '#e8e8ee'); px(x, 6, 1, 4, 1, L.skin); }
    } else {
      if (view === 'front' && L.open) { // the delinquent way: jacket open over a loud shirt
        px(x, 6, 1, 4, h, L.shirt || '#c8202c'); px(x, 6, 1, 4, 1, sh(L.shirt || '#c8202c', 0.7)); px(x, 5, 1, 1, h, UNI_O); px(x, 10, 1, 1, h, UNI_O); px(x, 7, 1, 2, 2, L.skin);
      } else if (view === 'front') {
        px(x, 6, 1, 4, 2, UNI_O); px(x, 6, 1, 4, 1, '#d8d8e0');           // stand collar, a white line inside
        px(x, 8, 1, 1, h, UNI_D);
        for (let yy = 3; yy < h; yy += 2) px(x, 7, yy, 1, 1, '#e8c060');  // gold buttons
      } else { px(x, 6, 1, 4, 1, UNI_O); px(x, 8, 3, 1, h - 3, UNI_D); }
    }
    cache.set(key, c); return c;
  }
  // PHYSICAL: a bulkier chest — the torso is widened at the sides (the number and collar stay crisp in the middle)
  function widen(base, bk) {
    if (!bk) return base;
    if (bk < 0) { // a slight frame: one column off each side of the chest
      const H = base.height, [c, x] = mk(base.width - 2, H), cp = (sx, w, dx) => x.drawImage(base, sx, 0, w, H, dx, 0, w, H);
      cp(0, 3, 0); cp(4, 8, 3); cp(13, 3, 11); return c;
    }
    const H = base.height, [c, x] = mk(base.width + bk * 2, H), cp = (sx, w, dx) => x.drawImage(base, sx, 0, w, H, dx, 0, w, H);
    cp(0, 4, 0);                                            // left edge
    for (let i = 0; i < bk; i++) cp(3, 1, 4 + i);           // the chest gets wider (left)
    cp(4, 8, 4 + bk);                                        // the middle (collar, number) untouched
    for (let i = 0; i < bk; i++) cp(12, 1, 12 + bk + i);    // wider (right)
    cp(12, 4, 12 + bk * 2);                                  // right edge
    return c;
  }
  function torso(L, view, h) {
    const bk = view === 'side' ? 0 : (L.bulk || 0);
    if (bk) { const key = 'tb|' + [L.outfit, L.jersey, L.trim, L.num, L.n, L.skin, view, h, bk].join('|'); let c = cache.get(key); if (!c) { c = widen(torso0(L, view, h), bk); cache.set(key, c); } return c; }
    return torso0(L, view, h);
  }
  function torso0(L, view, h) {
    if (L.outfit === 'gakuran' || L.outfit === 'sailor') return torsoUni(L, view, h);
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
    const uni = L.outfit === 'gakuran' || L.outfit === 'sailor', girl = L.outfit === 'sailor';
    const sleeve = uni ? UNI : fur, sleeveD = uni ? UNI_D : furD;
    // height: 1m60 … 2m17 stretches the legs and torso (the head stays the same pixels; the whole body is also scaled a
    // touch when it's drawn, so tall people look tall and small ones small)
    const tall = GK.clamp(Math.round(((L.h || 182) - 182) / 5), -5, 7);
    const legLen = 9 + Math.ceil(tall / 2), torsoH = 9 + Math.floor(tall / 2);
    const bk = side ? 0 : (L.bulk || 0); // PHYSICAL: wider shoulders, thicker arms
    const armW = 2 + ((L.bulk || 0) >= 2 ? 1 : 0), legW = 3 + ((L.bulk || 0) >= 3 ? 1 : (L.bulk || 0) < 0 ? -1 : 0);
    const cx = S.FX, FY = S.FY;
    const run = pose === 'run' || pose === 'dribble';
    const stride = run ? st.stride : 0;
    const ph = st.phase || 0, s1 = Math.sin(ph), c1 = Math.cos(ph);
    const crouch = pose === 'defend' || pose === 'tired' ? 2 : pose === 'screen' || pose === 'hold' || pose === 'feint' ? 1 : pose === 'stagger' ? 1 : 0;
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
    const shoe = uni ? (girl ? '#5a3a22' : '#151517') : L.shoe || '#22222a', sock = uni ? (girl ? (L.sock || '#1d2029') : UNI) : L.sock || '#f4f4f0';
    const legC = uni && !girl ? UNI : fur, legD = uni && !girl ? UNI_D : furD;
    const leg = (hx0, f, near) => {
      pline(x, hx0, hipY + 1, f.x, f.y - 3, legW, near ? legC : legD);
      if (girl) pline(x, hx0 + (f.x - hx0) * 0.5, (hipY + f.y) / 2, f.x, f.y - 3, 3, near ? sock : sh(sock, 0.8)); // knee socks
      px(x, f.x - 1, f.y - 3, 3, 1, sock);
      px(x, f.x - 2 + (side ? -1 : 0), f.y - 2, 4 + (side ? 1 : 0), 2, near ? shoe : sh(shoe, 0.8)); px(x, f.x - 2 + (side ? -1 : 0), f.y - 1, 4 + (side ? 1 : 0), 1, sh(shoe, 1.5));
    };

    // ---- arms: hand targets relative to the shoulders, by pose (this is the whole "animation system")
    const shL = { x: cx - (side ? 0 : 5 + bk), y: torsoTop + 2 }, shR = { x: cx + (side ? 0 : 5 + bk), y: torsoTop + 2 };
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
      case 'tired': { const k = torsoH + 4; hl = side ? { x: -3, y: k } : { x: 1, y: k }; hr = side ? { x: -2, y: k } : { x: -1, y: k }; break; } // hands on the knees, gasping
      default: hl = { x: -1, y: 8 + sway }; hr = { x: 1, y: 8 - sway };
    }
    const hand = (sh0, h0, near) => {
      const hx = sh0.x + h0.x, hy = sh0.y + h0.y;
      pline(x, sh0.x, sh0.y, hx, hy, armW, near ? sleeve : sleeveD);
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
    const sw = side ? 6 : 10 + bk * 2, sx0 = cx - (side ? 3 : 5 + bk);
    if (girl) { // a pleated skirt, flaring out
      for (let k = 0; k < 6; k++) { const w = sw + Math.round(k * 0.8), x0 = cx - Math.floor(w / 2); px(x, x0 - 1, shortsTop + k, w + 2, 1, UNI_O); px(x, x0, shortsTop + k, w, 1, UNI); for (let q = x0 + 1; q < x0 + w; q += 2) px(x, q, shortsTop + k, 1, 1, k > 1 ? UNI_D : UNI); }
      px(x, cx - Math.floor((sw + 4) / 2), shortsTop + 5, sw + 4, 1, UNI_L);
    } else if (uni) { px(x, sx0 - 1, shortsTop, sw + 2, 5, UNI_O); px(x, sx0, shortsTop, sw, 5, UNI); px(x, sx0, shortsTop, sw, 1, '#0c0d12'); px(x, cx - 1, shortsTop, 2, 1, '#8a8a90'); } // trousers + belt
    else {
      px(x, sx0 - 1, shortsTop, sw + 2, 5, sh(L.shorts, 0.5));
      px(x, sx0, shortsTop, sw, 5, L.shorts); px(x, sx0, shortsTop + 4, sw, 1, sh(L.shorts, 0.82));
      if (!side) { px(x, sx0, shortsTop + 1, 1, 4, L.trim); px(x, sx0 + sw - 1, shortsTop + 1, 1, 4, L.trim); px(x, cx, shortsTop + 3, 1, 2, sh(L.shorts, 0.6)); }
    }
    // torso + head
    x.drawImage(tor, cx - 8 - bk, torsoTop - 1);
    const hy0 = headNeck - HH + 1;
    x.drawImage(hd, cx - 9, hy0 + (pose === 'stagger' ? Math.round(Math.sin(t * 30)) : 0));
    res.top = hy0 + (hd._top || 7) - 1 - FY; // head top, relative to the feet
    res.waist = shortsTop + 2 - FY;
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
  S.lookKey = (l) => (l.key = [l.skin, l.hair, l.hairStyle, l.band, l.eye, l.glasses || '', l.fem ? 'f' : ''].join(','));

  // ---------------------------------------------------------------- a big BUST for the dialogs (head + chest, front)
  // drawn small and shown huge (pixelated) — the same art as on the court, just up close
  S.bust = function (L0, outfit) {
    const L = Object.assign({}, L0); if (outfit) L.outfit = outfit; if (!L.key) S.lookKey(L);
    const key = 'bust|' + L.key + '|' + (L.outfit || 'jersey') + '|' + (L.jersey || '') + (L.n || '') + '|' + (L.bulk || 0) + '|' + (L.h || 182) + (L.open ? '|o' + L.shirt : '');
    let c = cache.get(key); if (c) return c;
    const [tmp] = mk(S.CW, S.CH);
    const res = S.compose(tmp, Object.assign({}, L, { h: 182 }), { view: 'front', pose: 'idle', t: 0.4, phase: 0, stride: 0 });
    const top = S.FY + res.top - 2, bottom = Math.min(S.CH, S.FY + res.waist + 5), W = 28;
    let x; [c, x] = mk(W, bottom - top);
    x.drawImage(tmp, S.FX - W / 2, top, W, bottom - top, 0, 0, W, bottom - top);
    cache.set(key, c); return c;
  };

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
