// Gakusei — THE WORLD (story mode): every place you can walk around, built from rooms, areas and buildings.
//   home              your apartment (start of every day; sleep here)
//   1F / 2F / roof    Seirin High's main building and grounds (fixed: furniture stays inside the walls, doors stay clear,
//                     every room can be entered; the pool is a proper fenced pool; the gym is its own building)
//   gym               inside the gym: the high school's own court, bleachers, stage, storage
//   town              the city (320 × 280 m — twice Mirehollow): the station, the shopping street, Maji Burger, karaoke,
//                     the arcade, ramen, the riverside streetball court, the big park with a full court and a shrine, the
//                     hospital, the arena, apartments and houses — and Seirin's front gate
//   burger, konbini, karaoke, ramen, arcade, sports, cafe, hospital   shop and building interiors
// Coordinates are metres (1 tile = 1 m); collision on a 0.5 m grid (1 m in town). Big maps are drawn in cached chunks.
'use strict';
(function (GK) {
  const WD = (GK.world = {});
  const PS = 16; WD.PS = PS;
  const T = { void: 0, grass: 1, path: 2, tile: 3, wood: 4, hall: 5, bath: 6, gym: 7, water: 8, deck: 9, track: 10, field: 11, concrete: 12, wall: 13, fence: 14, stairs: 15, mat: 16, sand: 17, roofEdge: 18, road: 19, walk: 20, roof: 21, carpet: 22, dirt: 23, cross: 24, rail: 25, bridge: 26, tatami: 27, asphalt: 28, plaza: 29, hedge: 30 };
  WD.T = T;
  const BLOCK = new Set([T.void, T.wall, T.fence, T.water, T.roofEdge, T.roof, T.rail, T.hedge]);
  const FLOOR_OF = { class: T.wood, staff: T.hall, principal: T.wood, stairs: T.stairs, wcm: T.bath, wcf: T.bath, genkan: T.tile, nurse: T.hall, cafeteria: T.hall, store: T.hall, canteen: T.tile, hall: T.hall, dojo: T.mat, art: T.wood, lit: T.wood, changing: T.bath, library: T.wood, lab: T.hall, music: T.wood, hut: T.concrete, bedroom: T.wood, living: T.wood, kitchen: T.tile, entry: T.tile, bathroom: T.bath, storage: T.concrete, locker: T.bath, shop: T.tile, burger: T.tile, karaoke: T.carpet, booth: T.carpet, ramen: T.wood, arcade: T.carpet, cafe: T.wood, ward: T.hall, lobby: T.tile, council: T.carpet, gymfloor: T.gym };

  // ================================================================ the builder
  function B(id, W, H, G) {
    const b = { id, W, H, G: G || 2, tiles: new Uint8Array(W * H), obj: [], spots: [], portals: [], doors: [], clear: [], buildings: [] };
    b.set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) b.tiles[y * W + x] = t; };
    b.at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? b.tiles[y * W + x] : T.void);
    b.fill = (x0, y0, x1, y1, t) => { for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) b.tiles[y * W + x] = t; };
    b.put = (type, x, y, w = 1, h = 1, o = {}) => { const ob = Object.assign({ type, x, y, w, h, solid: true }, o); b.obj.push(ob); return ob; };
    b.area = (name, x0, y0, x1, y1, o = {}) => b.spots.push(Object.assign({ name, type: 'area', x0, y0, x1, y1 }, o));
    b.portal = (r, to, at, name, o = {}) => b.portals.push(Object.assign({ r, to, at, name }, o));
    // a walled room; doors: a string of sides ('S', 'N', 'E', 'W') or explicit [[x, y], …] wall tiles to open
    b.room = (name, type, x0, y0, x1, y1, doors = '', o = {}) => {
      const fl = o.floor != null ? o.floor : FLOOR_OF[type] != null ? FLOOR_OF[type] : T.hall;
      b.fill(x0, y0, x1, y1, fl);
      if (!o.open) {
        for (let x = x0; x < x1; x++) { b.set(x, y0, T.wall); b.set(x, y1 - 1, T.wall); }
        for (let y = y0; y < y1; y++) { b.set(x0, y, T.wall); b.set(x1 - 1, y, T.wall); }
      }
      const w = x1 - x0, hh = y1 - y0, opened = [];
      const open = (x, y, side) => { b.set(x, y, fl); opened.push([x, y, side]); b.doors.push([x, y, fl]); };
      if (typeof doors === 'string') for (const side of doors) {
        if (side === 'S' || side === 'N') { const y = side === 'S' ? y1 - 1 : y0; const xs = w >= 9 ? [x0 + 2, x1 - 3] : [x0 + Math.floor(w / 2)]; xs.forEach((x) => open(x, y, side)); }
        if (side === 'W' || side === 'E') { const x = side === 'W' ? x0 : x1 - 1, y = Math.floor((y0 + y1) / 2); open(x, y, side); open(x, y - 1, side); }
      } else doors.forEach(([x, y, side]) => open(x, y, side || (y === y0 ? 'N' : y === y1 - 1 ? 'S' : x === x0 ? 'W' : 'E')));
      // keep a corridor in front of every door free of furniture (2 m deep, inside the room)
      opened.forEach(([x, y, side]) => { const dx = side === 'W' ? 1 : side === 'E' ? -1 : 0, dy = side === 'N' ? 1 : side === 'S' ? -1 : 0; b.clear.push([Math.min(x, x + dx * 2) - 0.2, Math.min(y, y + dy * 2) - 0.2, Math.max(x, x + dx * 2) + 1.2, Math.max(y, y + dy * 2) + 1.2]); });
      b.spots.push(Object.assign({ name, type, x0, y0, x1, y1 }, o.spot || {}));
      if (FURNISH[type]) FURNISH[type](b, x0 + 1, y0 + 1, x1 - 1, y1 - 1, o);
      return { x0, y0, x1, y1, doors: opened };
    };
    // a town building seen from above: a roof with a front wall (south), a sign, and a door that leads inside
    b.building = (x0, y0, x1, y1, o = {}) => {
      b.fill(x0, y0, x1, y1, T.roof);
      const bd = Object.assign({ x0, y0, x1, y1 }, o); b.buildings.push(bd);
      if (o.door) { const [dx, dy] = o.door; b.set(dx, dy, o.doorFloor || T.walk); if (o.wide) b.set(dx + 1, dy, o.doorFloor || T.walk); if (o.to) b.portal([dx, dy, dx + (o.wide ? 2 : 1), dy + 1], o.to, o.at, o.name || 'inside', { enter: true, building: bd }); }
      if (o.name) b.spots.push({ name: o.name, type: 'building', x0, y0, x1, y1: y1 + 2 });
      return bd;
    };
    return b;
  }
  // after building: drop furniture that ended up in a wall / outside its room / blocking a door
  function tidy(b) {
    for (const [x, y, fl] of b.doors) if (b.at(x, y) === T.wall) b.set(x, y, fl); // a later room's wall can't close an earlier room's door
    const inWall = (o) => { for (let y = Math.floor(o.y); y < Math.ceil(o.y + o.h); y++) for (let x = Math.floor(o.x); x < Math.ceil(o.x + o.w); x++) { const t = b.at(x, y); if (t === T.wall || t === T.void || t === T.roof) return true; } return false; };
    const blocks = (o) => b.clear.some(([x0, y0, x1, y1]) => o.x < x1 && o.x + o.w > x0 && o.y < y1 && o.y + o.h > y0);
    b.obj = b.obj.filter((o) => o.keep || !o.solid || (!inWall(o) && !blocks(o)));
  }
  function collision(b) {
    const G = b.G, GW = b.W * G, GH = b.H * G, solid = new Uint8Array(GW * GH);
    for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) if (BLOCK.has(b.tiles[y * b.W + x])) for (let k = 0; k < G * G; k++) solid[(y * G + Math.floor(k / G)) * GW + x * G + (k % G)] = 1;
    for (const o of b.obj) if (o.solid) { const cx0 = Math.floor(o.x * G), cy0 = Math.floor(o.y * G), cx1 = Math.ceil((o.x + o.w) * G), cy1 = Math.ceil((o.y + o.h) * G); for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) if (x >= 0 && y >= 0 && x < GW && y < GH) solid[y * GW + x] = 1; }
    for (const p of b.portals) { const [x0, y0, x1, y1] = p.r; for (let y = Math.floor(y0 * G); y < Math.ceil(y1 * G); y++) for (let x = Math.floor(x0 * G); x < Math.ceil(x1 * G); x++) if (x >= 0 && y >= 0 && x < GW && y < GH) solid[y * GW + x] = 0; }
    Object.assign(b, { solid, GW, GH });
  }

  // ================================================================ furniture by room type
  const FURNISH = {
    class: (b, ix0, iy0, ix1, iy1) => {
      const w = ix1 - ix0, hh = iy1 - iy0;
      b.put('board', ix0 + 1, iy0, w - 2, 0.4, { solid: false });
      b.put('tdesk', ix0 + Math.floor(w / 2) - 1, iy0 + 1, 2, 0.8);
      const cols = GK.clamp(Math.floor((w - 0.4) / 1.6), 2, 5), rows = GK.clamp(Math.floor((hh - 2.9) / 1.25), 1, 4), gap = (w - cols * 0.9) / (cols + 1);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) b.put('desk', ix0 + gap + c * (0.9 + gap), iy0 + 2.2 + r * 1.25, 0.9, 0.7, { seat: true });
      b.put('lockers', ix0, iy0 + 1.6, 0.5, Math.max(1, hh - 3.6)); // along the side wall, never across a door
    },
    staff: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; for (let i = 0; i < Math.floor((w - 1) / 2); i++) { b.put('desk', ix0 + 1 + i * 2, iy0 + 2, 1.6, 0.8); b.put('desk', ix0 + 1 + i * 2, iy0 + 3, 1.6, 0.8); } b.put('shelf', ix0, iy0, w, 0.6); b.put('coffee', ix1 - 1, iy1 - 1.2, 1, 1); },
    principal: (b, ix0, iy0, ix1, iy1) => { b.put('bigdesk', ix0 + 2, iy0 + 1, 2.5, 1); b.put('sofa', ix0 + 1, iy0 + 3.6, 2.5, 0.8); b.put('trophy', ix1 - 1, iy0, 1, 2.6); b.put('flag', ix0, iy0, 0.6, 0.6, { solid: false }); },
    wcm: (b, ix0, iy0, ix1, iy1) => { for (let i = 0; i < 2; i++) b.put('stall', ix0 + i * 1.2, iy0 + 2.2, 1.1, 2.4, { col: '#8ab0d8' }); b.put('urinal', ix1 - 0.6, iy0 + 1.8, 0.5, 0.5); b.put('sink', ix0, iy0 + 0.3, 1, 0.6); },
    wcf: (b, ix0, iy0, ix1, iy1) => { for (let i = 0; i < 2; i++) b.put('stall', ix0 + i * 1.2, iy0 + 2.2, 1.1, 2.4, { col: '#e8a0b8' }); b.put('sink', ix0, iy0 + 0.3, 1, 0.6); b.put('mirror', ix0 + 1.1, iy0 + 0.1, 1, 0.3, { solid: false }); },
    genkan: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; for (let i = 0; i < Math.floor((w - 1) / 2.6); i++) b.put('getabako', ix0 + 0.6 + i * 2.6, iy0 + 1.2, 1.8, 0.6); b.put('umbrella', ix1 - 1, iy0, 0.8, 0.8); b.put('notice', ix0, iy0, 2, 0.3, { solid: false }); },
    nurse: (b, ix0, iy0, ix1, iy1) => { for (let i = 0; i < 2; i++) b.put('bed', ix0 + 0.3 + i * 2.3, iy0 + 0.6, 1.2, 2.2, { bed: true }); b.put('curtain', ix0 + 1.7, iy0 + 0.4, 0.2, 2.6, { solid: false }); b.put('desk', ix1 - 1.6, iy1 - 1.2, 1.4, 0.8); b.put('cabinet', ix1 - 0.7, iy0, 0.6, 1.6); },
    cafeteria: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix0, iy0, w, 0.7); for (let r = 0; r < 2; r++) for (let c = 0; c < Math.floor((w - 1) / 4); c++) b.put('table', ix0 + 0.8 + c * 4, iy0 + 1.6 + r * 2.2, 3, 0.9); b.put('vending', ix1 - 1, iy1 - 1, 0.9, 0.8, { col: '#e8b830', vend: true }); },
    store: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix0 + 1, iy0, w - 2, 0.8, { col: '#e8b830', shop: 'store' }); b.put('breadrack', ix0 + 2, iy0 + 0.9, w - 4, 0.5, { solid: false, keep: true }); b.put('table', ix0 + 0.8, iy0 + 3, 3, 0.9); b.put('table', ix1 - 3.8, iy0 + 3, 3, 0.9); b.put('vending', ix1 - 1, iy1 - 1, 0.9, 0.8, { col: '#e8b830', vend: true }); },
    canteen: (b, ix0, iy0, ix1, iy1) => {
      const w = ix1 - ix0;
      b.put('counter', ix0 + 2, iy0, w - 8, 0.9, { col: '#d8d0c0', shop: 'canteen' }); b.put('menuboard', ix0 + 3, iy0 - 0.95, w - 10, 0.8, { solid: false, keep: true, text: 'カレー · うどん · 定食 · CURRY · UDON · SET MEAL' });
      b.put('ticket', ix1 - 5, iy0, 1.2, 0.8, { col: '#2a6ae8' }); b.put('vending', ix1 - 3.4, iy0, 0.9, 0.8, { col: '#c8202c', vend: true }); b.put('vending', ix1 - 2.4, iy0, 0.9, 0.8, { col: '#f4f4f4', vend: true });
      for (let r = 0; r < 3; r++) for (let c = 0; c < Math.floor((w - 2) / 5); c++) b.put('table', ix0 + 1.5 + c * 5, iy0 + 3 + r * 3, 3.4, 1.1);
      b.put('plant', ix0, iy1 - 1, 0.6, 0.6); b.put('plant', ix1 - 0.7, iy1 - 1, 0.6, 0.6);
    },
    stairs: (b, ix0, iy0, ix1, iy1, o) => b.put('steps', ix0, iy0 + 1, ix1 - ix0, iy1 - iy0 - 1, { solid: false, dir: o.dir }),
    dojo: (b, ix0, iy0, ix1) => { b.put('kamiza', ix0 + 1.5, iy0, 4, 0.6); b.put('rack', ix0, iy0 + 2, 0.5, 3.6); },
    art: (b, ix0, iy0, ix1, iy1) => { b.put('easel', ix0 + 0.5, iy0 + 1.5, 0.8, 0.8); b.put('easel', ix0 + 2.2, iy0 + 1.5, 0.8, 0.8); b.put('table', ix0, iy1 - 2.4, ix1 - ix0, 0.9); },
    lit: (b, ix0, iy0, ix1, iy1) => { b.put('shelf', ix0, iy0, ix1 - ix0, 0.6); b.put('table', ix0 + 0.5, iy0 + 2.6, ix1 - ix0 - 1, 1.2); b.put('kettle', ix1 - 0.8, iy1 - 1, 0.6, 0.6); },
    changing: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; for (let i = 0; i < Math.floor(w / 2.4); i++) b.put('lockers', ix0 + i * 2.4, iy0, 1.6, 0.6); b.put('bench', ix0 + 1, iy0 + 2.2, 3, 0.6); b.put('bench', ix1 - 4, iy0 + 2.2, 3, 0.6); },
    library: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; for (let i = 0; i < Math.floor((w - 1) / 2.6); i++) b.put('shelf', ix0 + 0.5 + i * 2.6, iy0, 1.8, 2.2); b.put('table', ix0 + 1, iy1 - 2.2, 4, 1); b.put('table', ix0 + 6.5, iy1 - 2.2, Math.min(4, w - 7.5), 1); b.put('counter', ix1 - 1, iy0 + 2.6, 1, 2); },
    lab: (b, ix0, iy0) => { for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) b.put('bench2', ix0 + 0.5 + c * 3.2, iy0 + 1 + r * 2.4, 2.4, 1.1); b.put('skeleton', ix0 + 6.6, iy0, 0.7, 0.7); },
    music: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('piano', ix0 + 3, iy1 - 1.6, 2.4, 1.2); for (let r = 0; r < 2; r++) for (let c = 0; c < Math.floor((w - 1) / 1.4); c++) b.put('chair', ix0 + 0.6 + c * 1.4, iy0 + 2.4 + r * 1.5, 0.6, 0.6); b.put('drums', ix1 - 1.8, iy1 - 1.6, 1.4, 1.2); },
    hut: (b, ix0, iy0) => b.put('door', ix0 - 1, iy0 + 2, 1, 2, { solid: false }),
    council: (b, ix0, iy0, ix1) => { b.put('table', ix0 + 1, iy0 + 2, ix1 - ix0 - 2, 1.2); b.put('shelf', ix0, iy0, ix1 - ix0, 0.6); },
    // --- home
    bedroom: (b, ix0, iy0, ix1, iy1) => { b.put('bed', ix0 + 0.2, iy0 + 0.3, 1.3, 2.3, { bed: true, home: true, col: '#5a7ab8' }); b.put('desk', ix1 - 1.8, iy0, 1.6, 0.8); b.put('chair', ix1 - 1.3, iy0 + 0.9, 0.6, 0.6, { solid: false }); b.put('closet', ix0, iy1 - 2.2, 0.6, 2); b.put('poster', ix0 + 2, iy0 - 0.9, 1.2, 0.8, { solid: false, keep: true }); b.put('rug', ix0 + 2, iy0 + 2, 2, 1.4, { solid: false }); b.put('ball', ix0 + 1.8, iy1 - 0.8, 0.5, 0.5, { solid: false }); },
    living: (b, ix0, iy0, ix1, iy1) => { b.put('sofa', ix1 - 1, iy0 + 1, 0.8, 2.4, { col: '#7a6a5a' }); b.put('tv', ix0 + 0.8, iy0, 1.8, 0.5); b.put('lowtable', ix0 + 1, iy0 + 1.6, 1.4, 0.9); },
    kitchen: (b, ix0, iy0, ix1, iy1) => { b.put('counter', ix1 - 0.8, iy0 + 1, 0.7, 2.6); b.put('fridge', ix1 - 0.9, iy0, 0.8, 0.8, { fridge: true }); b.put('table', ix0 + 3.8, iy0 + 2.4, 1.8, 0.9); },
    entry: (b, ix0, iy0, ix1) => { b.put('getabako', ix0, iy0, 1.2, 0.5); },
    bathroom: (b, ix0, iy0, ix1, iy1) => { b.put('tub', ix0, iy0, 1.6, 1, { solid: false }); b.put('sink', ix0, iy1 - 0.6, 0.8, 0.5, { solid: false }); },
    // --- gym
    gymfloor: (b, ix0, iy0, ix1, iy1, o) => {
      const cx0 = o.court[0], cy0 = o.court[1];
      b.put('court2', cx0, cy0, 28, 15, { solid: false, paint: o.paint, floor: o.floor, crest: o.crest });
      b.put('hoopW', cx0 - 1.2, cy0 + 6.5, 0.5, 2, { keep: true }); b.put('hoopE', cx0 + 28.7, cy0 + 6.5, 0.5, 2, { keep: true });
      b.put('bleach', cx0 + 2, iy0, 24, 2.2, { keep: true });
      b.put('benchrow', cx0 + 4, cy0 + 16.2, 7, 0.6); b.put('benchrow', cx0 + 17, cy0 + 16.2, 7, 0.6);
      b.put('cart', ix1 - 1.4, iy1 - 2.4, 1, 1.2); b.put('scorer', cx0 + 12.5, cy0 + 16, 3, 0.8);
      b.put('banner', cx0 + 9, iy0 - 0.95, 10, 0.8, { solid: false, keep: true, text: o.banner || '誠凛高校 バスケットボール部', col: o.bannerCol });
    },
    storage: (b, ix0, iy0, ix1, iy1) => { b.put('cart', ix0, iy0, 1, 1.2); b.put('mats', ix0 + 1.4, iy0, 2, 1.2); b.put('cart', ix0, iy1 - 1.3, 1, 1.2); },
    locker: (b, ix0, iy0, ix1) => { for (let i = 0; i < Math.floor((ix1 - ix0) / 1.8); i++) b.put('lockers', ix0 + i * 1.8, iy0, 1.4, 0.6); b.put('bench', ix0 + 0.6, iy0 + 2, 3, 0.6); },
    // --- town interiors
    burger: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix0 + 1, iy0, w - 2, 0.9, { col: '#c8202c', shop: 'burger' }); b.put('menuboard', ix0 + 2, iy0 - 0.95, w - 4, 0.8, { solid: false, keep: true }); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.put('table2', ix0 + 1 + c * (w - 2) / 3, iy0 + 3 + r * 2.4, 1.4, 1, { col: '#e8b830' }); },
    konbini: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix1 - 3.2, iy1 - 3.2, 2.6, 0.8, { shop: 'konbini' }); for (let i = 0; i < 3; i++) b.put('gondola', ix0 + 1 + i * 2.6, iy0 + 2, 1, 5); b.put('fridge2', ix0, iy0, w - 1, 0.8); b.put('magazine', ix0, iy1 - 1, 3, 0.6); },
    karaoke: (b, ix0, iy0, ix1, iy1) => { b.put('counter', ix0 + 1, iy1 - 2, 3, 0.8, { shop: 'karaoke' }); },
    booth: (b, ix0, iy0, ix1, iy1) => { b.put('sofa', ix0, iy0 + 1, 0.8, iy1 - iy0 - 2, { col: '#7a2a8a' }); b.put('ktv', ix1 - 0.6, iy0 + 1, 0.5, 1.6, { karaoke: true }); b.put('lowtable', ix0 + 1.2, iy0 + 1.4, 1.2, 1.4); },
    ramen: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix0 + 1, iy0 + 1.6, w - 2, 0.8, { col: '#8a5a30', shop: 'ramen' }); for (let i = 0; i < Math.floor((w - 2) / 1.2); i++) b.put('stool', ix0 + 1.3 + i * 1.2, iy0 + 2.8, 0.5, 0.5, { solid: false }); b.put('noren', ix0 + 1, iy0, w - 2, 0.6, { solid: false, keep: true }); b.put('table2', ix0 + 1, iy1 - 2, 1.6, 1, { col: '#a87848' }); b.put('table2', ix1 - 3, iy1 - 2, 1.6, 1, { col: '#a87848' }); },
    arcade: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; for (let i = 0; i < Math.floor(w / 1.4); i++) b.put('cabinet2', ix0 + i * 1.4, iy0, 1, 1, { col: ['#c8202c', '#2a6ae8', '#e8b830', '#3aa86a'][i % 4] }); b.put('hoopgame', ix0 + 1, iy1 - 2.4, 1.6, 2, { hoopgame: true }); b.put('hoopgame', ix0 + 3.2, iy1 - 2.4, 1.6, 2, { hoopgame: true }); b.put('crane', ix1 - 2, iy1 - 2, 1.4, 1.4); },
    sports: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix1 - 3, iy1 - 2, 2.6, 0.8, { shop: 'sports' }); for (let i = 0; i < 3; i++) b.put('shoerack', ix0 + 0.5 + i * 2.2, iy0, 1.6, 0.6); b.put('ballbin', ix0 + 1, iy0 + 3, 1.2, 1.2); b.put('rack2', ix0 + 3.4, iy0 + 3, 2, 0.6); },
    cafe: (b, ix0, iy0, ix1, iy1) => { const w = ix1 - ix0; b.put('counter', ix0 + 1, iy0, w - 2, 0.8, { col: '#6a4a3a', shop: 'cafe' }); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) b.put('table2', ix0 + 1 + c * (w - 2) / 3, iy0 + 3 + r * 2.6, 1.2, 1, { col: '#d8c0a0' }); b.put('plant', ix1 - 0.8, iy1 - 0.8, 0.6, 0.6); },
    lobby: (b, ix0, iy0, ix1, iy1) => { b.put('counter', ix1 - 5, iy1 - 4.4, 4, 0.8, { col: '#e8eef4' }); b.put('sofa', ix0, iy1 - 1, 3, 0.8, { col: '#6a8aa8' }); b.put('plant', ix0, iy1 - 2.4, 0.6, 0.6); },
    ward: (b, ix0, iy0, ix1, iy1) => { b.put('bed', ix0 + 0.4, iy0 + 0.4, 1.2, 2.2, { col: '#e8eef4' }); b.put('cabinet', ix0 + 1.8, iy0 + 0.4, 0.6, 0.6); b.put('window2', ix0 + 0.4, iy0 - 0.95, 2.4, 0.8, { solid: false, keep: true }); b.put('chair', ix0 + 1.9, iy0 + 1.6, 0.6, 0.6, { solid: false }); },
  };

  // ================================================================ the maps
  const DEFS = {};
  // ---------------------------------------------------------------- Seirin High: the main building (both floors share the plan)
  const SB = { x0: 26, x1: 74, y0: 26, y1: 44, cy0: 34, cy1: 37 };
  WD.SB = SB;
  const N = (name, type, x0, x1) => [name, type, x0, SB.y0, x1, SB.cy0 + 1, 'S'];   // north of the corridor (shares the corridor wall)
  const So = (name, type, x0, x1) => [name, type, x0, SB.cy1 - 1, x1, SB.y1, 'N'];  // south of the corridor
  const SCHOOL_ROOMS = {
    '1F': [N('Class 1-A', 'class', 26, 36), N('Class 1-B', 'class', 35, 45), N('Class 1-C', 'class', 44, 54), N('Staff room', 'staff', 53, 64), N("Principal's office", 'principal', 63, 74),
      So('West stairs', 'stairs', 26, 31), So("Boys' toilets", 'wcm', 30, 35), So("Girls' toilets", 'wcf', 34, 39), So('Entrance (genkan)', 'genkan', 38, 51), So("Nurse's office", 'nurse', 50, 57), So('School store', 'store', 56, 70), So('East stairs', 'stairs', 69, 74)],
    '2F': [N('Class 2-A', 'class', 26, 36), N('Class 2-B', 'class', 35, 45), N('Class 2-C', 'class', 44, 54), N('Class 3-A', 'class', 53, 64), N('Class 3-B', 'class', 63, 74),
      So('West stairs', 'stairs', 26, 31), So("Boys' toilets", 'wcm', 30, 35), So("Girls' toilets", 'wcf', 34, 39), So('Library', 'library', 38, 52), So('Science lab', 'lab', 51, 59), So('Music room', 'music', 58, 70), So('East stairs', 'stairs', 69, 74)],
  };
  function schoolFloor(b, fl) {
    // the corridor first, then rooms on both sides (their walls are shared with it)
    b.fill(SB.x0, SB.cy0, SB.x1, SB.cy1, T.hall);
    for (const [name, type, x0, y0, x1, y1, d] of SCHOOL_ROOMS[fl]) {
      const r = b.room(name, type, x0, y0, x1, y1, d, { dir: fl });
      if (type === 'stairs') for (let x = x0 + 1; x < x1 - 1; x++) b.set(x, y0, T.stairs); // the stairwell opens onto the corridor
    }
    b.fill(SB.x0 + 1, SB.cy0 + 1, SB.x1 - 1, SB.cy1 - 1, T.hall);
    b.spots.push({ name: 'Corridor', type: 'hall', x0: SB.x0, y0: SB.cy0, x1: SB.x1, y1: SB.cy1 });
    // corridor ends: exits on the ground floor, windows upstairs
    for (const x of [SB.x0, SB.x1 - 1]) { b.set(x, SB.cy0, T.wall); b.set(x, SB.cy0 + 1, fl === '1F' ? T.hall : T.wall); b.set(x, SB.cy0 + 2, fl === '1F' ? T.hall : T.wall); }
    // the stairs between floors (step on the top steps)
    if (fl === '1F') { b.portal([27, 41, 30, 43], '2F', [28.5, 39.6], 'up to 2F', { stairs: true }); b.portal([70, 41, 73, 43], '2F', [71.5, 39.6], 'up to 2F', { stairs: true }); }
    else { b.portal([27, 41, 30, 43], '1F', [28.5, 39.6], 'down to 1F', { stairs: true }); b.portal([70, 41, 73, 43], 'roof', [70.5, 41.5], 'up to the roof', { stairs: true }); }
  }
  DEFS['1F'] = { name: 'Seirin High', W: 96, H: 92, outdoor: true, build() {
    const b = B('1F', 96, 92);
    b.fill(0, 0, 96, 92, T.grass);
    // the grounds
    b.fill(26, 46, 74, 62, T.tile);                                     // courtyard
    b.fill(44, 62, 52, 92, T.path); b.fill(38, 82, 58, 92, T.path);       // front path & the gate apron
    b.fill(24, 44, 26, 64, T.path); b.fill(74, 44, 76, 64, T.path); b.fill(24, 62, 76, 64, T.path); // side paths
    b.fill(74, 34, 78, 38, T.path);                                     // corridor → the gym
    b.fill(22, 38, 26, 41, T.path);                                     // corridor → the clubhouse
    b.fill(3, 50, 22, 62, T.concrete);                                  // bike lot
    b.fill(58, 66, 95, 90, T.field);
    for (let y = 66; y < 90; y++) for (let x = 58; x < 95; x++) { const dx = (x + 0.5 - 76.5) / 17.5, dy = (y + 0.5 - 78) / 11.5, r = Math.hypot(dx, dy); if (r > 0.78 && r < 1.0) b.set(x, y, T.track); }
    b.fill(88, 50, 95, 56, T.concrete); b.area('Behind the gym', 88, 50, 95, 56);
    // ---- the OUTDOOR COURT (south-west): asphalt, a fence, two hoops — the casual players' court
    b.fill(3, 62, 24, 65, T.path);
    b.fill(3, 65, 39, 88, T.asphalt); b.put('court3', 7, 69, 28, 15, { solid: false, keep: true }); b.put('fence2', 3, 65, 36, 0.4, { keep: true });
    b.put('hoopW', 6.3, 75.5, 0.5, 2, { keep: true }); b.put('hoopE', 35.2, 75.5, 0.5, 2, { keep: true });
    b.put('bench', 9, 85.6, 2, 0.6); b.put('bench', 29, 85.6, 2, 0.6); b.put('vending', 37.6, 85.4, 0.9, 0.8, { col: '#2a6ae8', vend: true });
    b.spots.push({ name: 'Outdoor court', type: 'court', street: true, x0: 3, y0: 65, x1: 39, y1: 88 });
    // ---- the CAFETERIA HALL (north of the main building), reached round the west end
    b.fill(41, 20, 47, 25, T.path); b.fill(23, 23, 47, 25, T.path); b.fill(23, 25, 26, 41, T.path);
    b.building(30, 7, 58, 21, { name: 'Cafeteria hall', door: [43, 20], wide: true, to: 'canteen', at: [13, 14.2], roof: '#9a8a7a', sign: '食堂 CAFETERIA', front: '#e8e0d0', doorFloor: T.path, kind: 'canteen' });
    b.portals[b.portals.length - 1].out = [44, 22.4];
    // fences around the grounds, the gate gap at the bottom
    for (let x = 0; x < 96; x++) { b.set(x, 0, T.fence); b.set(x, 91, x >= 40 && x < 56 ? T.path : T.fence); }
    for (let y = 0; y < 92; y++) { b.set(0, y, T.fence); b.set(95, y, T.fence); }
    // ---- the POOL (fenced, its own changing house, deck, lanes, starting blocks, showers, lifeguard chair, bleachers)
    b.fill(63, 1, 95, 25, T.deck);
    for (let x = 63; x < 95; x++) { b.set(x, 1, T.fence); if (x < 77 || x > 79) b.set(x, 24, T.fence); }
    for (let y = 1; y < 25; y++) b.set(63, y, T.fence);
    b.fill(77, 24, 80, 26, T.path); b.fill(77, 26, 80, 27, T.path);
    b.fill(68, 10, 92, 20, T.water);
    b.room('Pool changing rooms', 'changing', 65, 2, 77, 8, 'S');
    for (let x = 69; x < 92; x += 3) b.put('lane', x + 1.5, 10, 0, 10, { solid: false });
    for (let x = 69; x < 92; x += 3) b.put('block', x + 0.9, 9.3, 1, 0.6);
    b.put('lifeguard', 92.4, 13.5, 1, 1.4); b.put('shower', 80, 2.2, 6, 0.6, { solid: false }); b.put('bench', 87, 3, 3, 0.6); b.put('bench', 87, 5, 3, 0.6);
    b.put('deckchair', 65, 11, 1.8, 0.8); b.put('deckchair', 65, 14, 1.8, 0.8); b.put('deckchair', 65, 17, 1.8, 0.8);
    b.put('bleach', 70, 21.4, 20, 1.6); b.put('planter', 64, 22.4, 2, 1); b.put('planter', 92, 22.4, 2, 1);
    b.area('Pool', 63, 1, 95, 25);
    // ---- the park, the pond and the shrine path
    b.fill(8, 10, 16, 16, T.water);
    b.fill(4, 4, 15, 5, T.path); b.fill(12, 5, 13, 30, T.path); b.fill(4, 20, 15, 21, T.path); b.fill(12, 30, 13, 34, T.path);
    // ---- the TENNIS COURTS (the tennis club practises here after school)
    b.fill(15, 3, 29, 31, T.concrete); b.put('tennis', 16.5, 5, 11, 24, { solid: false, keep: true }); b.put('fence2', 15, 3, 14, 0.4, { keep: true });
    b.put('bench', 15.4, 29.6, 2, 0.6); b.put('bench', 25.6, 29.6, 2, 0.6);
    b.area('Tennis courts', 15, 3, 29, 31);
    b.area('Park', 2, 2, 15, 32);
    // ---- the clubhouse: kendo, art, literature, the student council
    b.room('Kendo dojo', 'dojo', 3, 34, 12, 46, 'S');
    b.room('Art club', 'art', 11, 34, 17, 46, 'S');
    b.room('Literature club', 'lit', 16, 34, 23, 46, 'S');
    b.fill(3, 46, 23, 48, T.path);
    // ---- the gym building (you go in through its door)
    b.building(78, 26, 95, 50, { name: 'Gym', door: [78, 36], to: 'gym', at: [2.2, 15], roof: '#7a8a9a', sign: '体育館', front: '#c8c0b0', doorFloor: T.path });
    b.set(78, 37, T.path); b.portals[b.portals.length - 1].r = [78, 36, 79, 38];
    // ---- the main building
    schoolFloor(b, '1F');
    for (let x = 41; x < 48; x++) b.set(x, SB.y1 - 1, T.tile); // the main doors (out of the genkan onto the courtyard)
    b.fill(45, 44, 48, 46, T.tile);
    // trees, benches, a fountain, vending machines, the gate, bike racks, a flagpole
    [[4, 8], [6, 25], [3, 15], [28, 48], [34, 48], [66, 48], [72, 48], [28, 60], [72, 60], [41, 66], [55, 66], [41, 74], [55, 74], [41, 84], [60, 84], [8, 30], [1, 90], [86, 60], [60, 22], [60, 4]].forEach(([x, y], i) => b.put('tree', x, y, 1, 1, { tall: true, pink: i % 3 !== 2 }));
    [[7, 22], [10, 9], [30, 52], [68, 52], [30, 57], [68, 57], [36, 60], [62, 60], [26, 66], [34, 66]].forEach(([x, y]) => b.put('bench', x, y, 2, 0.6));
    b.put('fountain', 48, 52, 4, 4); b.put('vending', 26, 45, 1, 0.9, { col: '#c8202c', vend: true }); b.put('vending', 27.1, 45, 1, 0.9, { col: '#2a6ae8', vend: true }); b.put('vending', 72.9, 45, 1, 0.9, { col: '#f4f4f4', vend: true });
    b.put('gatepost', 38.6, 89, 1.2, 2); b.put('gatepost', 56.2, 89, 1.2, 2); b.put('gatesign', 40, 89.4, 3.4, 0.8, { solid: false, keep: true });
    b.put('flagpole', 52.5, 64.5, 0.4, 0.4);
    for (let x = 5; x < 21; x += 2) b.put('bikes', x, 52, 0.6, 3);
    b.area('Front gate', 38, 82, 58, 92, { gate: true }); b.area('Front path', 44, 62, 52, 82); b.area('Courtyard', 26, 46, 74, 62); b.area('Sports field', 58, 66, 95, 90); b.area('Bike lot', 3, 50, 22, 62); b.area('Seirin grounds', 0, 0, 96, 92);
    // the front gate: walk out → home or town (A)
    b.portal([40, 90, 56, 92], 'gate', [48, 88], 'the front gate', { menu: 'gate' });
    return b;
  } };
  DEFS['2F'] = { name: 'Seirin High · 2F', W: 96, H: 92, build() {
    const b = B('2F', 96, 92); b.fill(0, 0, 96, 92, T.void); schoolFloor(b, '2F');
    b.area('2F', 0, 0, 96, 92); return b;
  } };
  DEFS.roof = { name: 'Seirin High · roof', W: 96, H: 92, outdoor: true, build() {
    const b = B('roof', 96, 92); b.fill(0, 0, 96, 92, T.void); b.fill(SB.x0, SB.y0, SB.x1, SB.y1, T.concrete);
    for (let x = SB.x0; x < SB.x1; x++) { b.set(x, SB.y0, T.roofEdge); b.set(x, SB.y1 - 1, T.roofEdge); }
    for (let y = SB.y0; y < SB.y1; y++) { b.set(SB.x0, y, T.roofEdge); b.set(SB.x1 - 1, y, T.roofEdge); }
    b.room('Roof stairwell', 'hut', 68, 38, 74, 44, 'W');
    b.put('tank', 30, 28, 5, 4); b.put('bench', 40, 30, 2, 0.6); b.put('bench', 46, 30, 2, 0.6); b.put('bench', 40, 40, 2, 0.6); b.put('bench', 52, 40, 2, 0.6); b.put('vent', 58, 29, 2, 2); b.put('vent', 62, 29, 2, 2); b.put('planter', 28, 40, 3, 1); b.put('planter', 56, 40, 3, 1);
    b.portal([71, 42, 73, 43], '2F', [71.5, 39.6], 'down to 2F', { stairs: true });
    b.area('Rooftop', SB.x0, SB.y0, SB.x1, SB.y1); return b;
  } };
  // ---------------------------------------------------------------- inside the gym
  DEFS.gym = { name: 'Seirin High · gym', W: 40, H: 30, build() {
    const b = B('gym', 40, 30); b.fill(0, 0, 40, 30, T.void);
    b.room('Gym', 'gymfloor', 0, 2, 40, 28, [[0, 14, 'W'], [0, 15, 'W']], { court: [6, 6.5] });
    b.room('Storage', 'storage', 33, 2, 40, 7, [[34, 6, 'S'], [35, 6, 'S']]);
    b.room('Locker room', 'locker', 0, 22, 7, 28, [[3, 22, 'N'], [4, 22, 'N']]);
    b.put('stage', 1, 3, 4.4, 4, { keep: true });
    b.spots.push({ name: 'Court', type: 'court', x0: 6, y0: 6.5, x1: 34, y1: 21.5 });
    b.portal([0, 14, 1, 16], '1F', [76.6, 36.5], 'out to the grounds', { door: true });
    return b;
  } };
  // ---------------------------------------------------------------- the cafeteria hall
  DEFS.canteen = { name: 'Seirin High · cafeteria', W: 26, H: 16, build() {
    const b = B('canteen', 26, 16); b.fill(0, 0, 26, 16, T.void);
    b.room('Cafeteria', 'canteen', 0, 0, 26, 16, [[12, 15, 'S'], [13, 15, 'S']]);
    b.portal([12, 15, 14, 16], '1F', [44, 22.4], 'out to the grounds', { door: true });
    b.entry = [13, 14.2]; return b;
  } };
  // ---------------------------------------------------------------- other schools' gyms (in town): the same gym, their floor, their banner
  const RIVAL_GYM = { kaijo: ['Kaijō', '海常高校 バスケットボール部', '#c89a62', '#2a5ad8', '#e8c890', 'rgba(42,90,216,0.55)', '海'], shutoku: ['Shūtoku', '秀徳高校 バスケットボール部', '#d8b07a', '#e88a18', '#f0cc98', 'rgba(244,150,32,0.6)', '秀'], too: ['Tōō', '桐皇学園 バスケットボール部', '#b88a58', '#24242a', '#d0a070', 'rgba(36,36,42,0.6)', '桐'] };
  WD.RIVAL_GYM = RIVAL_GYM;
  for (const key of Object.keys(RIVAL_GYM)) {
    const [short, banner, floor, col, court, paint, crest] = RIVAL_GYM[key], id = 'gym_' + key;
    DEFS[id] = { name: `${short} · gym`, W: 40, H: 30, school: key, build() {
      const b = B(id, 40, 30); b.fill(0, 0, 40, 30, T.void);
      b.room(`${short} gym`, 'gymfloor', 0, 2, 40, 28, [[0, 14, 'W'], [0, 15, 'W']], { court: [6, 6.5], banner, bannerCol: col, floor: court, paint, crest });
      b.room(`${short} storage`, 'storage', 33, 2, 40, 7, [[34, 6, 'S'], [35, 6, 'S']]);
      b.room(`${short} locker room`, 'locker', 0, 22, 7, 28, [[3, 22, 'N'], [4, 22, 'N']]);
      b.spots.push({ name: `${short} court`, type: 'court', x0: 6, y0: 6.5, x1: 34, y1: 21.5 });
      b.portal([0, 14, 1, 16], 'town', null, 'outside', { door: true, back: true });
      b.entry = [2.2, 15]; b.floorCol = floor; return b;
    } };
  }
  // ---------------------------------------------------------------- your apartment
  DEFS.home = { name: 'Home', W: 18, H: 14, build() {
    const b = B('home', 18, 14); b.fill(0, 0, 18, 14, T.void);
    b.room('Your room', 'bedroom', 1, 1, 9, 8, [[8, 4, 'E'], [8, 5, 'E']]);
    b.room('Living room', 'living', 8, 1, 17, 8, [[11, 7, 'S'], [12, 7, 'S']]);
    b.room('Kitchen', 'kitchen', 8, 7, 17, 13, [[11, 7, 'N'], [12, 7, 'N'], [8, 9, 'W'], [8, 10, 'W']]);
    b.room('Bathroom', 'bathroom', 1, 7, 5, 13, [[4, 9, 'E'], [4, 10, 'E']]);
    b.room('Entrance', 'entry', 4, 7, 9, 13, [[4, 9, 'W'], [4, 10, 'W'], [8, 9, 'E'], [8, 10, 'E'], [6, 12, 'S']]);
    b.portal([6, 12, 7, 13], 'door', [6.5, 11.2], 'the front door', { menu: 'home' });
    return b;
  } };
  // ---------------------------------------------------------------- shop & building interiors (one door out to town)
  const INTERIOR = (name, type, w, h, extra) => ({ name, W: w, H: h, build() {
    const b = B(type, w, h); b.fill(0, 0, w, h, T.void);
    b.room(name, type, 0, 0, w, h, [[Math.floor(w / 2), h - 1, 'S'], [Math.floor(w / 2) - 1, h - 1, 'S']]);
    if (extra) extra(b, w, h);
    b.portal([Math.floor(w / 2) - 1, h - 1, Math.floor(w / 2) + 1, h], 'town', null, 'outside', { door: true, back: true });
    b.entry = [Math.floor(w / 2), h - 2];
    return b;
  } });
  DEFS.burger = INTERIOR('Maji Burger', 'burger', 16, 13);
  DEFS.konbini = INTERIOR('Konbini', 'konbini', 12, 11);
  DEFS.karaoke = INTERIOR('Karaoke UTA', 'karaoke', 18, 13, (b) => { b.room('Booth 1', 'booth', 1, 1, 7, 7, [[6, 4, 'E']]); b.room('Booth 2', 'booth', 11, 1, 17, 7, [[11, 4, 'W']]); });
  DEFS.ramen = INTERIOR('Ramen Hanabi', 'ramen', 13, 10);
  DEFS.arcade = INTERIOR('Game Center', 'arcade', 16, 12);
  DEFS.sports = INTERIOR('Sports Kanda', 'sports', 12, 10);
  DEFS.cafe = INTERIOR('Café Lemon', 'cafe', 13, 11);
  DEFS.hospital = INTERIOR('Hospital', 'lobby', 18, 14, (b) => { b.room('Room 304', 'ward', 1, 1, 7, 6, [[4, 5, 'S']]); b.room('Room 305', 'ward', 10, 1, 17, 6, [[13, 5, 'S']]); });

  // ---------------------------------------------------------------- THE TOWN
  // roads (8 m: a sidewalk, 6 m of asphalt, a sidewalk) as explicit segments; blocks between them by district
  //   columns  c0 0-33 · c1 42-97 · c2 106-161 · c3 170-225 · c4 234-289 · c5 298-319
  //   rows     r0 14-33 · r1 42-87 · r2 96-141 · r3 150-195 · r4 204-243 · the riverside 252-263 · the river 264-273
  const ROADS_H = [[34, 0, 234], [88, 0, 320], [142, 0, 320], [196, 0, 106], [196, 226, 320], [244, 0, 320]];
  const ROADS_V = [[34, 14, 252], [98, 14, 252], [162, 34, 150], [226, 14, 252], [290, 88, 252]];
  WD.TOWN = { W: 320, H: 280, ROADS_H, ROADS_V };
  const SHOPS = [ // [x0, y0, x1, y1, interior, sign, roof colour, door faces south?]
    [107, 97, 121, 107, 'burger', 'MAJI BURGER', '#c8202c', true], [123, 97, 135, 107, 'konbini', 'KONBINI 24', '#3a9a5a', true], [137, 97, 153, 107, 'karaoke', 'KARAOKE ♪ UTA', '#7a3a9a', true],
    [107, 117, 119, 127, 'ramen', 'ラーメン 花火', '#8a5a30', false], [121, 117, 137, 127, 'arcade', 'GAME CENTER', '#2a6ae8', false], [139, 117, 151, 127, 'sports', 'SPORTS KANDA', '#e88a2a', false], [153, 117, 161, 127, 'cafe', 'CAFÉ LEMON', '#6a4a3a', false],
  ];
  DEFS.town = { name: 'Tokyo · Seirin ward', W: 320, H: 280, G: 1, outdoor: true, build() {
    const W0 = 320, H0 = 280, b = B('town', W0, H0, 1);
    b.fill(0, 0, W0, H0, T.grass);
    // the train line along the top, the river along the bottom
    b.fill(0, 4, W0, 6, T.fence); b.fill(0, 6, W0, 12, T.rail); b.fill(0, 12, W0, 14, T.fence);
    b.fill(0, 264, W0, 274, T.water);
    // roads, crossings, bridges
    for (const [y, x0, x1] of ROADS_H) { b.fill(x0, y, x1, y + 1, T.walk); b.fill(x0, y + 1, x1, y + 7, T.road); b.fill(x0, y + 7, x1, y + 8, T.walk); }
    for (const [x, y0, y1] of ROADS_V) { b.fill(x, y0, x + 1, y1, T.walk); b.fill(x + 1, y0, x + 7, y1, T.road); b.fill(x + 7, y0, x + 8, y1, T.walk); }
    for (const [x, y0v, y1v] of ROADS_V) for (const [y, x0h, x1h] of ROADS_H) {
      if (x + 8 <= x0h || x >= x1h || y + 8 <= y0v || y >= y1v) continue;
      b.fill(x + 1, y + 1, x + 7, y + 7, T.road);
      for (let k = x + 1; k < x + 7; k += 2) { if (y - 1 >= y0v) b.set(k, y - 1, T.cross); if (y + 8 < y1v) b.set(k, y + 8, T.cross); }
      for (let k = y + 1; k < y + 7; k += 2) { if (x - 1 >= x0h) b.set(x - 1, k, T.cross); if (x + 8 < x1h) b.set(x + 8, k, T.cross); }
    }
    for (const x of [98, 226]) b.fill(x, 252, x + 8, 280, T.bridge);
    const house = (x0, y0, w, h, col) => { b.fill(x0 - 1, y0 - 1, x0 + w + 1, y0 + h + 2, T.dirt); b.building(x0, y0, x0 + w, y0 + h, { roof: col, kind: 'house' }); b.put('hedge2', x0 - 1, y0 + h + 1, w + 2, 0.6); };
    const office = (x0, y0, x1, y1, col, kind) => b.building(x0, y0, x1, y1, { roof: col, front: '#cfcac0', kind: kind || 'office' });
    // r0: apartments, offices, the STATION (its plaza spans c2+c3)
    office(4, 16, 30, 32, '#7a7a82', 'apartment'); office(44, 16, 64, 32, '#8a8a8a'); office(68, 16, 95, 32, '#7a6a6a');
    b.fill(106, 14, 226, 34, T.plaza);
    b.building(146, 15, 186, 25, { name: 'Seirin Station', roof: '#5a6a7a', front: '#e8e4dc', sign: '誠凛駅 STATION', kind: 'station' });
    b.building(188, 26, 194, 31, { name: 'Koban', roof: '#e8e8e8', front: '#f4f4f4', sign: '交番 KOBAN', kind: 'koban' }); b.area('Koban', 186, 26, 196, 34);
    b.put('clock', 165, 28, 1, 1); b.put('busstop', 120, 30, 3, 1); b.put('taxi', 200, 29, 3.4, 1.6); b.put('taxi', 206, 29, 3.4, 1.6);
    [[110, 17], [126, 17], [200, 17], [216, 17], [112, 28], [214, 28]].forEach(([x, y]) => b.put('tree', x, y, 1, 1, { tall: true, pink: true }));
    b.area('Station plaza', 106, 14, 226, 34);
    // the ARENA (c4+c5, r0+r1)
    b.fill(234, 14, 320, 88, T.plaza); b.building(246, 22, 310, 72, { name: 'Tokyo Metropolitan Gym', roof: '#9aa8b8', front: '#e8e8e8', sign: '東京都体育館 ARENA', kind: 'arena' }); b.area('Arena plaza', 234, 14, 320, 88);
    // r1: apartments; YOUR building and the houses around it; offices
    office(4, 44, 30, 62, '#8a8070', 'apartment'); office(4, 66, 30, 86, '#6a7a8a', 'apartment');
    b.building(44, 44, 62, 64, { name: 'Sakura Heights', door: [52, 63], to: 'home', at: [6.5, 11.2], roof: '#8a6a5a', front: '#d8c8b0', sign: 'さくらハイツ', kind: 'apartment', home: true });
    b.portals[b.portals.length - 1].out = [52.5, 65];
    b.fill(51, 64, 55, 88, T.walk); b.put('bikes', 56, 65, 0.6, 2.6); b.put('mailbox', 49, 65, 0.8, 0.6);
    [[66, 44, '#5a6a8a'], [80, 44, '#8a4a3a'], [66, 58, '#4a6a4a'], [80, 58, '#7a6a3a'], [44, 72, '#6a5a7a'], [62, 72, '#8a5a4a'], [80, 72, '#5a5a5a']].forEach(([x, y, c]) => house(x, y, 10, 8, c));
    office(108, 44, 132, 86, '#8a8a7a'); office(136, 44, 160, 86, '#707a7a'); office(172, 44, 196, 62, '#7a8088'); office(200, 44, 224, 62, '#8a7a6a'); office(172, 66, 224, 86, '#6a7088', 'apartment');
    // r2: the parking lot, offices, the SHOPPING STREET (a covered arcade between two rows of shops), the mall
    b.fill(2, 96, 32, 142, T.asphalt); b.area('Parking lot', 2, 96, 32, 142);
    for (let y = 98; y < 138; y += 5) for (let x = 4; x < 30; x += 4) if (GK.seeded(x * 7 + y)() < 0.7) b.put('car', x, y, 2, 3.4, { col: ['#c8202c', '#f4f4f4', '#2a2a30', '#2a6ae8', '#c8c8c8', '#e8b830'][(x + y) % 6] });
    const school = (x0, y0, x1, y1, key, sign, roof) => { const dx = Math.floor((x0 + x1) / 2) - 1; b.building(x0, y0, x1, y1, { name: GK.TEAMS[key].name, roof, front: '#e8e2d6', sign, kind: 'school', door: [dx, y1 - 1], wide: true, to: 'gym_' + key, doorFloor: T.walk }); b.portals[b.portals.length - 1].out = [dx + 1, y1 + 0.9]; b.fill(dx, y1, dx + 2, y1 + 3, T.walk); };
    school(44, 98, 96, 118, 'shutoku', '秀徳高校 SHŪTOKU', '#8a7a5a'); office(44, 122, 96, 140, '#8a7066');
    b.fill(106, 96, 162, 142, T.plaza); b.area('Shopping street', 106, 96, 162, 142);
    for (const [x0, y0, x1, y1, inner, sign, col, south] of SHOPS) {
      const dx = Math.floor((x0 + x1) / 2) - 1;
      b.building(x0, y0, x1, y1, { name: DEFS[inner].name, sign, roof: col, front: '#e8e0d0', door: [dx, south ? y1 - 1 : y0], wide: true, to: inner, kind: 'shop', faceNorth: !south, doorFloor: T.plaza });
      b.portals[b.portals.length - 1].out = [dx + 1, south ? y1 + 0.9 : y0 - 0.9];
    }
    b.put('arcadeRoof', 106, 107, 56, 10, { solid: false, keep: true });
    [[110, 111], [126, 111], [142, 111]].forEach(([x, y]) => b.put('planter', x, y, 2, 1));
    b.put('vending', 155, 98, 0.9, 0.8, { col: '#c8202c', vend: true }); b.put('vending', 156.1, 98, 0.9, 0.8, { col: '#2a6ae8', vend: true });
    b.put('fountain', 130, 131, 4, 4); [[112, 134], [146, 134]].forEach(([x, y]) => b.put('bench', x, y, 2, 0.6)); [[108, 130], [158, 130], [108, 139], [158, 139]].forEach(([x, y]) => b.put('tree', x, y, 1, 1, { tall: true }));
    b.building(172, 98, 224, 140, { name: 'Mall', roof: '#7a6a7a', front: '#e4e0e8', sign: 'MALL · ショッピング', kind: 'mall' });
    school(236, 98, 288, 138, 'kaijo', '海常高校 KAIJŌ', '#5a7aa8'); office(300, 98, 318, 140, '#6a7a6a');
    // r3: houses, SEIRIN HIGH's front (walk through its gate → the school), apartments
    [[4, 152, '#6a5a4a'], [17, 152, '#5a6a7a'], [4, 166, '#7a5a5a'], [17, 166, '#5a7a5a'], [4, 180, '#6a6a8a'], [17, 180, '#8a7a5a']].forEach(([x, y, c]) => house(x, y, 10, 8, c));
    b.building(44, 152, 96, 178, { name: 'Seirin High', roof: '#8a9aa8', front: '#e8e2d6', sign: '誠凛高校 SEIRIN', kind: 'school' });
    b.fill(60, 178, 74, 196, T.path); b.put('gatepost', 59, 190, 1, 2); b.put('gatepost', 74, 190, 1, 2);
    b.portal([61, 179, 73, 181], '1F', [48, 87], 'Seirin High', { school: true });
    [[46, 184], [54, 184], [80, 184], [88, 184]].forEach(([x, y]) => b.put('tree', x, y, 1, 1, { tall: true, pink: true }));
    b.area('Seirin High (front gate)', 42, 150, 98, 196);
    school(236, 152, 288, 190, 'too', '桐皇学園 TŌŌ', '#4a4a52'); office(300, 152, 318, 190, '#8a7a6a', 'apartment');
    // the CENTRAL PARK (c2+c3, r3+r4): a full outdoor court, the pond, the SHRINE
    b.fill(106, 150, 226, 244, T.grass); b.area('Central park', 106, 150, 226, 244);
    b.fill(106, 192, 226, 195, T.path); b.fill(164, 150, 167, 244, T.path);
    b.fill(116, 153, 152, 176, T.asphalt); b.put('court3', 120, 156, 28, 15, { solid: false, keep: true }); b.put('fence2', 116, 153, 36, 0.4, { keep: true });
    b.put('hoopW', 119.3, 162.5, 0.5, 2, { keep: true }); b.put('hoopE', 148.2, 162.5, 0.5, 2, { keep: true });
    b.spots.push({ name: 'Park court', type: 'court', street: true, x0: 116, y0: 153, x1: 152, y1: 176 });
    b.fill(118, 202, 152, 232, T.water); b.fill(114, 198, 156, 202, T.path);
    b.fill(184, 152, 222, 190, T.dirt); b.building(190, 154, 214, 168, { name: 'Shrine', roof: '#8a2a2a', front: '#c8a070', sign: '神社', kind: 'shrine' });
    b.put('torii', 199.5, 186, 5, 1.2, { solid: false, keep: true });
    [['たこ焼き', 'takoyaki'], ['焼きそば', 'yakisoba'], ['金魚すくい', 'goldfish'], ['わたあめ', 'candy'], ['射的', 'shoot'], ['かき氷', 'kakigori']].forEach(([txt, k], i) => b.put('yatai', i < 3 ? 186 : 210.5, 172 + (i % 3) * 5, 3.4, 1.8, { text: txt, stall: k, keep: true })); b.put('lantern', 194, 176, 0.8, 0.8); b.put('lantern', 209, 176, 0.8, 0.8); b.put('saisen', 200, 170, 4, 1); b.area('Shrine', 184, 150, 226, 192);
    for (let i = 0; i < 52; i++) { const x = 107 + ((i * 37) % 117), y = 151 + ((i * 53) % 92); if (b.at(x, y) === T.grass && b.at(x + 1, y) === T.grass && b.at(x, y + 1) === T.grass) b.put('tree', x, y, 1, 1, { tall: true, pink: i % 4 === 0 }); }
    [[122, 190], [142, 190], [172, 197], [192, 197], [128, 236], [178, 236]].forEach(([x, y]) => b.put('bench', x, y, 2, 0.6));
    // r4: houses, the HOSPITAL, apartments
    [[4, 206, '#5a5a6a'], [17, 206, '#7a6a5a'], [4, 222, '#6a7a6a'], [17, 222, '#8a5a6a'], [44, 206, '#5a6a6a'], [58, 206, '#7a5a4a'], [72, 206, '#5a5a7a'], [44, 222, '#6a6a5a'], [58, 222, '#8a6a6a'], [72, 222, '#6a7a8a']].forEach(([x, y, c]) => house(x, y, 10, 8, c));
    b.building(236, 206, 288, 236, { name: 'Hospital', roof: '#e8eef4', front: '#f4f6f8', sign: '病院 HOSPITAL', door: [261, 235], wide: true, to: 'hospital', kind: 'hospital', doorFloor: T.walk });
    b.portals[b.portals.length - 1].out = [262, 237.4]; b.fill(259, 236, 265, 244, T.walk);
    b.put('ambulance', 270, 238, 4, 1.8); b.area('Hospital', 234, 204, 290, 244);
    office(300, 206, 318, 240, '#8a7a6a', 'apartment');
    // the RIVERSIDE: a streetball court by the water, cherry trees
    b.fill(126, 253, 148, 264, T.asphalt); b.put('court4', 128, 254, 18, 9.4, { solid: false, keep: true }); b.put('hoopN', 136, 253.2, 2, 0.6, { keep: true }); b.put('fence2', 126, 253, 22, 0.4, { keep: true });
    b.spots.push({ name: 'Riverside court', type: 'court', street: true, x0: 126, y0: 253, x1: 148, y1: 264 });
    [[110, 255], [118, 257], [156, 255], [168, 257], [182, 255], [196, 257], [210, 255], [6, 255], [20, 257], [34, 255], [60, 257], [80, 255], [240, 255], [256, 257], [272, 255], [300, 257]].forEach(([x, y]) => b.put('tree', x, y, 1, 1, { tall: true, pink: true }));
    b.area('Riverside', 0, 252, 320, 264);
    // ---- TOKYO: every free lot in the commercial / residential blocks gets a narrow building (a zakkyo with its vertical
    // signs, a little shop, an izakaya, a clinic…), the rest is paved; green stays in the park, the shrine, the riverside
    const R = GK.seeded(4242);
    const GREEN = [[106, 150, 226, 244], [0, 250, 320, 266], [42, 150, 98, 196], [234, 14, 320, 88]];
    const green = (x, y) => GREEN.some(([a, b2, c, d]) => x >= a && x < c && y >= b2 && y < d);
    const objAt = (x0, y0, x1, y1) => b.obj.some((o) => o.x < x1 && o.x + o.w > x0 && o.y < y1 && o.y + o.h > y0);
    const freeLot = (x0, y0, w, h) => { for (let y = y0 - 1; y < y0 + h + 2; y++) for (let x = x0 - 1; x < x0 + w + 1; x++) { if (b.at(x, y) !== T.grass || green(x, y)) return false; } return !objAt(x0 - 1, y0 - 1, x0 + w + 1, y0 + h + 2); };
    const SIGNS = ['居酒屋', '歯科', '不動産', 'カラオケ', '美容室', 'ラーメン', '薬局', '書店', 'クリーニング', 'パチンコ', 'カフェ', '整骨院', '学習塾', '焼肉', '寿司', '喫茶', '質屋', 'ゲーム', '漫画喫茶', '牛丼', 'ホテル', '花屋', '眼科', '銀行'];
    const NEON = ['#ff3a6a', '#3ae8ff', '#ffd23a', '#7aff5a', '#c85aff', '#ff8a2a', '#ffffff'];
    const ROOFS = ['#6a6a72', '#7a7270', '#5a6068', '#807a70', '#5e5a62', '#706a5a', '#8a8278', '#4e5258'];
    for (let y = 14; y < 250; y++) for (let x = 0; x < 318; x++) {
      if (b.at(x, y) !== T.grass || green(x, y)) continue;
      const w = 5 + Math.floor(R() * 7), h = 5 + Math.floor(R() * 5);
      if (!freeLot(x, y, w, h)) continue;
      const k = Math.floor(R() * SIGNS.length), tall = h >= 7;
      b.building(x, y, x + w, y + h, { roof: ROOFS[Math.floor(R() * ROOFS.length)], front: ['#d8d2c6', '#c8ccd0', '#e0d8c8', '#b8b4ac', '#d0c4b4'][Math.floor(R() * 5)], kind: tall ? 'zakkyo' : 'office', kanban: { text: SIGNS[k], col: NEON[Math.floor(R() * NEON.length)], side: R() < 0.5 ? 0 : 1 }, sign: R() < 0.35 ? SIGNS[(k + 5) % SIGNS.length] : null, lanterns: SIGNS[k] === '居酒屋' || SIGNS[k] === '焼肉' || SIGNS[k] === 'ラーメン' });
      x += w + 1;
    }
    for (let y = 14; y < 250; y++) for (let x = 0; x < W0; x++) if (b.at(x, y) === T.grass && !green(x, y)) b.set(x, y, T.walk);
    // the SCRAMBLE crossing in front of the station (and a big screen over it)
    b.put('scramble', 162, 34, 8, 8, { solid: false, keep: true });
    b.put('bigscreen', 172, 15, 10, 3, { solid: false, keep: true });
    // street furniture: lamps, utility poles (with their tangle of wires), vending machines everywhere
    const okLamp = (t) => t === T.grass || t === T.dirt || t === T.plaza || t === T.walk;
    for (const [y, x0, x1] of ROADS_H) for (let x = x0 + 6; x < x1 - 4; x += 12) { if (okLamp(b.at(x, y - 1))) b.put('lamp', x, y - 1, 0.4, 0.4); }
    for (const [x, y0, y1] of ROADS_V) for (let y = y0 + 6; y < y1 - 4; y += 14) { if (okLamp(b.at(x - 1, y))) b.put('lamp', x - 1, y, 0.4, 0.4); }
    b.wires = [];
    for (const [y, x0, x1] of ROADS_H) { let prev = null; for (let x = x0 + 3; x < x1 - 2; x += 9) { if (b.at(x, y + 7) !== T.walk || green(x, y + 8)) { prev = null; continue; } const o = b.put('pole', x, y + 7.3, 0.4, 0.4, { solid: false }); if (prev) b.wires.push([prev.x, prev.y, o.x, o.y]); prev = o; } }
    for (const [x, y0, y1] of ROADS_V) { let prev = null; for (let y = y0 + 4; y < y1 - 2; y += 10) { if (b.at(x + 7, y) !== T.walk || green(x + 8, y)) { prev = null; continue; } const o = b.put('pole', x + 7.3, y, 0.4, 0.4, { solid: false }); if (prev) b.wires.push([prev.x, prev.y, o.x, o.y]); prev = o; } }
    [[33, 74], [97, 70], [161, 182], [225, 120], [289, 160], [41, 190], [169, 60], [105, 38], [233, 50], [97, 120], [33, 160], [161, 60], [289, 110], [225, 200], [41, 236], [169, 236], [233, 236]].forEach(([x, y], i) => { const t = b.at(x, y); if (t === T.walk || t === T.plaza) { b.put('vending', x - 0.4, y, 0.9, 0.8, { col: ['#c8202c', '#2a6ae8', '#f4f4f4'][(x + y) % 3], vend: true }); if (i % 2 === 0 && b.at(x + 1, y) === t) b.put('vending', x + 0.6, y, 0.9, 0.8, { col: ['#3aa86a', '#e8b830', '#c8202c'][(x + y) % 3], vend: true }); } });
    b.area('Streets', 0, 0, W0, H0);
    return b;
  } };
  WD.DEFS = DEFS;
  // where the town door of each interior is (for coming back out)
  WD.townDoor = function (interior) { const m = WD.get('town'); const p = m.portals.find((q) => q.to === interior); return p ? (p.out || [p.r[0] + 1, p.r[3] + 0.8]) : [52, 67]; };

  // ================================================================ drawing
  const rnd = GK.seeded(42);
  const hash = (a, b) => { let h0 = (a * 374761393 + b * 668265263) | 0; h0 = (h0 ^ (h0 >>> 13)) * 1274126177 | 0; return ((h0 ^ (h0 >>> 16)) >>> 0) / 4294967296; };
  const TCOL = { [T.grass]: '#5f8f3e', [T.path]: '#c8b89a', [T.tile]: '#cfc6b4', [T.wood]: '#c8945a', [T.hall]: '#d6cebc', [T.bath]: '#dfe8ee', [T.gym]: '#d8a868', [T.water]: '#3a8ad8', [T.deck]: '#dcd8cf', [T.track]: '#c85a3a', [T.field]: '#4f8f3a', [T.concrete]: '#a4a4a0', [T.stairs]: '#bcb4a4', [T.mat]: '#c8c08a', [T.sand]: '#d8c088', [T.void]: '#20232a', [T.roofEdge]: '#7a7a78', [T.road]: '#4a4c52', [T.walk]: '#b8b2a6', [T.roof]: '#6a6a6a', [T.carpet]: '#8a3a4a', [T.dirt]: '#a88a62', [T.cross]: '#e8e8e8', [T.rail]: '#5a4a3a', [T.bridge]: '#9a8a7a', [T.tatami]: '#c8c08a', [T.asphalt]: '#55575c', [T.plaza]: '#c4bcae', [T.hedge]: '#3a6a2a' };
  function drawTile(x, m, tx, ty, X, Y) {
    const t = m.tiles[ty * m.W + tx];
    if (t === T.wall || t === T.fence || t === T.roof) return;
    x.fillStyle = (t === T.gym && m.floorCol) || TCOL[t] || '#888'; x.fillRect(X, Y, PS, PS);
    const n0 = hash(tx, ty), n1 = hash(tx + 31, ty * 7);
    switch (t) {
      case T.grass: case T.field:
        x.fillStyle = n0 < 0.33 ? 'rgba(40,80,20,0.16)' : n0 > 0.7 ? 'rgba(170,210,100,0.14)' : 'rgba(0,0,0,0)'; x.fillRect(X, Y, PS, PS);
        for (let k = 0; k < 7; k++) { const bx = X + Math.floor(hash(tx * 7 + k, ty) * 15), by = Y + Math.floor(hash(tx, ty * 5 + k) * 14); x.fillStyle = hash(k, tx + ty) < 0.55 ? 'rgba(25,60,15,0.35)' : 'rgba(160,215,95,0.35)'; x.fillRect(bx, by, 1, 2); }
        if (t === T.grass && n1 > 0.94) { x.fillStyle = ['#ffffff', '#ffe27a', '#f8a8c8', '#c8a8ff'][Math.floor(n0 * 4)]; x.fillRect(X + 5 + Math.floor(n0 * 6), Y + 6 + Math.floor(n1 * 4), 2, 2); }
        break;
      case T.path: case T.walk: case T.plaza: { const off = (ty % 2) * 8; x.fillStyle = 'rgba(90,70,40,0.25)'; x.fillRect(X, Y + PS - 1, PS, 1); x.fillRect(X + off, Y, 1, PS); x.fillStyle = n0 > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'; x.fillRect(X + 1, Y, PS - 2, PS - 1); if (t === T.plaza && (tx + ty) % 2) { x.fillStyle = 'rgba(160,140,110,0.18)'; x.fillRect(X, Y, PS, PS); } break; }
      case T.wood: case T.gym: for (let k = 0; k < 4; k++) { const bn = hash(tx * 3 + k, ty * 13 + k); x.fillStyle = bn > 0.6 ? 'rgba(255,230,190,0.10)' : bn < 0.3 ? 'rgba(70,35,10,0.10)' : 'rgba(0,0,0,0)'; x.fillRect(X, Y + k * 4, PS, 4); x.fillStyle = 'rgba(80,40,15,0.3)'; x.fillRect(X, Y + k * 4 + 3, PS, 1); if ((tx + k * 3 + ty) % 4 === 0) x.fillRect(X + Math.floor(bn * 14), Y + k * 4, 1, 3); } x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(X + 2, Y + 1, 5, 1); break;
      case T.hall: x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(X, Y, PS, 1); x.fillRect(X, Y, 1, PS); x.fillStyle = 'rgba(255,255,255,0.16)'; if ((tx + ty) % 2) x.fillRect(X + 1, Y + 1, PS - 2, PS - 2); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(X + 3, Y + 3, 5, 1); break;
      case T.tile: case T.deck: x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(X, Y, PS, 1); x.fillRect(X, Y, 1, PS); x.fillRect(X + 8, Y, 1, PS); x.fillRect(X, Y + 8, PS, 1); if (t === T.deck && n0 > 0.85) { x.fillStyle = 'rgba(90,160,220,0.12)'; x.fillRect(X + 2, Y + 2, 6, 4); } break;
      case T.bath: x.fillStyle = 'rgba(80,110,130,0.18)'; for (let k = 0; k < PS; k += 4) { x.fillRect(X + k, Y, 1, PS); x.fillRect(X, Y + k, PS, 1); } break;
      case T.water: { x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(X + ((tx * 3 + ty) % 12), Y + 4, 4, 1); x.fillRect(X + ((tx * 5 + ty * 3) % 11), Y + 11, 3, 1); x.fillStyle = 'rgba(0,40,100,0.18)'; x.fillRect(X, Y + 13, PS, 2); const up = m.tiles[(ty - 1) * m.W + tx]; if (ty > 0 && up !== T.water) { x.fillStyle = 'rgba(255,255,255,0.45)'; x.fillRect(X, Y, PS, 2); x.fillStyle = 'rgba(0,30,60,0.25)'; x.fillRect(X, Y + 2, PS, 2); } break; }
      case T.track: x.fillStyle = 'rgba(255,255,255,0.35)'; if ((tx + ty) % 3 === 0) x.fillRect(X, Y + 7, PS, 1); break;
      case T.concrete: case T.roofEdge: x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(X + Math.floor(n0 * 14), Y + Math.floor(n1 * 14), 2, 2); if (t === T.roofEdge) { x.fillStyle = '#5a5a58'; x.fillRect(X, Y, PS, PS); x.fillStyle = '#8a9a8a'; for (let k = 0; k < PS; k += 3) x.fillRect(X + k, Y, 1, PS); } break;
      case T.stairs: x.fillStyle = 'rgba(0,0,0,0.22)'; for (let k = 2; k < PS; k += 4) x.fillRect(X, Y + k, PS, 1); x.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 3; k < PS; k += 4) x.fillRect(X, Y + k, PS, 1); break;
      case T.mat: case T.tatami: x.fillStyle = 'rgba(80,90,30,0.3)'; x.fillRect(X, Y, PS, 1); x.fillRect(X + (ty % 2 ? 8 : 0), Y, 1, PS); break;
      case T.road: case T.asphalt: { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(X + Math.floor(n0 * 14), Y + Math.floor(n1 * 14), 1, 1); x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(X + Math.floor(n1 * 14), Y + Math.floor(n0 * 14), 1, 1);
        if (t === T.road && m.id === 'town') { const TW = WD.TOWN; const crossH = TW.ROADS_V.some(([vx, y0, y1]) => tx > vx && tx < vx + 7 && ty >= y0 && ty < y1), crossV = TW.ROADS_H.some(([hy, x0, x1]) => ty > hy && ty < hy + 7 && tx >= x0 && tx < x1); const inH = !crossH && TW.ROADS_H.some(([hy, x0, x1]) => ty === hy + 4 && tx >= x0 && tx < x1), inV = !crossV && TW.ROADS_V.some(([vx, y0, y1]) => tx === vx + 4 && ty >= y0 && ty < y1); if (inH && tx % 4 < 2) { x.fillStyle = '#e8d040'; x.fillRect(X, Y, PS, 1); } if (inV && ty % 4 < 2) { x.fillStyle = '#e8d040'; x.fillRect(X, Y, 1, PS); } }
        break; }
      case T.cross: x.fillStyle = '#4a4c52'; x.fillRect(X, Y, PS, PS); x.fillStyle = '#e8e8e8'; for (let k = 1; k < PS; k += 4) x.fillRect(X + k, Y + 1, 2, PS - 2); break;
      case T.rail: x.fillStyle = '#7a6a5a'; x.fillRect(X, Y, PS, PS); x.fillStyle = '#5a4a3a'; for (let k = 0; k < PS; k += 4) x.fillRect(X + k, Y, 2, PS); x.fillStyle = '#b8b8c0'; x.fillRect(X, Y + 4, PS, 1); x.fillRect(X, Y + 11, PS, 1); break;
      case T.bridge: x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(X, Y, PS, 1); x.fillStyle = '#6a5a4a'; if (m.tiles[ty * m.W + tx - 1] !== T.bridge) x.fillRect(X, Y, 2, PS); if (m.tiles[ty * m.W + tx + 1] !== T.bridge) x.fillRect(X + PS - 2, Y, 2, PS); break;
      case T.carpet: x.fillStyle = 'rgba(0,0,0,0.12)'; if ((tx + ty) % 2) x.fillRect(X, Y, PS, PS); x.fillStyle = 'rgba(255,220,120,0.12)'; x.fillRect(X + 7, Y + 7, 2, 2); break;
      case T.dirt: x.fillStyle = 'rgba(70,50,20,0.15)'; x.fillRect(X + Math.floor(n0 * 13), Y + Math.floor(n1 * 13), 3, 2); break;
      case T.void: if (m.id !== 'town') { x.fillStyle = 'rgba(255,255,255,0.03)'; if ((tx + ty) % 2) x.fillRect(X, Y, PS, PS); } break;
    }
  }
  function drawWall(x, m, tx, ty, X, Y) {
    const t = m.tiles[ty * m.W + tx], below = ty + 1 < m.H ? m.tiles[(ty + 1) * m.W + tx] : T.void;
    if (t === T.fence) { x.fillStyle = '#3a4a3a'; x.fillRect(X, Y + 4, PS, 2); x.fillRect(X, Y + 10, PS, 1); for (let k = 0; k < PS; k += 4) x.fillRect(X + k, Y + 2, 1, 12); return; }
    if (t !== T.wall) return;
    const homey = m.id === 'home' || DEFS[m.id] && DEFS[m.id].W < 20;
    x.fillStyle = homey ? '#efe6d6' : '#ebe5da'; x.fillRect(X, Y, PS, PS);
    x.fillStyle = '#f6f2ea'; x.fillRect(X, Y + 1, PS, 2);
    x.fillStyle = '#c9c0b2'; x.fillRect(X, Y + PS - 4, PS, 4);
    if (below !== T.wall && below !== T.void) { x.fillStyle = homey ? '#c8b89a' : '#b2a796'; x.fillRect(X, Y + PS - 6, PS, 6); x.fillStyle = '#8e8474'; x.fillRect(X, Y + PS - 2, PS, 2); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(X, Y + PS - 6, PS, 1); }
    x.fillStyle = 'rgba(40,30,20,0.35)'; x.fillRect(X, Y, PS, 1);
    // windows on the outside of the main building
    if ((m.id === '1F' || m.id === '2F') && (ty === SB.y0 || ty === SB.y1 - 1) && tx >= SB.x0 && tx < SB.x1 && (tx + ty) % 3 === 0) {
      x.fillStyle = '#7a7268'; x.fillRect(X + 2, Y + 2, PS - 4, 9); x.fillStyle = '#6aa0c8'; x.fillRect(X + 3, Y + 3, PS - 6, 7); x.fillStyle = '#c8e4f4'; x.fillRect(X + 3, Y + 3, PS - 6, 2); x.fillStyle = '#e8e0c8'; x.fillRect(X + 3, Y + 3, 2, 7); x.fillRect(X + PS - 5, Y + 3, 2, 7);
    }
  }
  function shadows(x, m, tx, ty, X, Y) {
    const t = m.tiles[ty * m.W + tx]; if (t === T.wall || t === T.fence || t === T.void || t === T.roof) return;
    const at = (a, b2) => (a >= 0 && b2 >= 0 && a < m.W && b2 < m.H ? m.tiles[b2 * m.W + a] : T.void);
    if (at(tx, ty - 1) === T.wall) { x.fillStyle = 'rgba(20,10,0,0.22)'; x.fillRect(X, Y, PS, 3); x.fillStyle = 'rgba(20,10,0,0.1)'; x.fillRect(X, Y + 3, PS, 3); }
    if (at(tx - 1, ty) === T.wall) { x.fillStyle = 'rgba(20,10,0,0.14)'; x.fillRect(X, Y, 2, PS); }
    if (at(tx + 1, ty) === T.wall) { x.fillStyle = 'rgba(20,10,0,0.1)'; x.fillRect(X + PS - 2, Y, 2, PS); }
    if (at(tx, ty - 1) === T.roof || at(tx, ty - 2) === T.roof) { x.fillStyle = 'rgba(10,10,20,0.18)'; x.fillRect(X, Y, PS, PS); }
    if (t === T.grass) { const edge = (a) => a === T.path || a === T.tile || a === T.concrete || a === T.track || a === T.walk || a === T.plaza; x.fillStyle = 'rgba(30,60,15,0.4)'; if (edge(at(tx, ty - 1))) x.fillRect(X, Y, PS, 1); if (edge(at(tx, ty + 1))) x.fillRect(X, Y + PS - 1, PS, 1); if (edge(at(tx - 1, ty))) x.fillRect(X, Y, 1, PS); if (edge(at(tx + 1, ty))) x.fillRect(X + PS - 1, Y, 1, PS); }
  }
  // a town building from above: the roof (with a ridge or rooftop units), the front wall with windows, the sign, the door
  function drawBuilding(x, bd, ox, oy) {
    const X = bd.x0 * PS - ox, Y = bd.y0 * PS - oy, w = (bd.x1 - bd.x0) * PS, h = (bd.y1 - bd.y0) * PS;
    const roof = bd.roof || '#6a6a6a', front = bd.front || '#cfcac0', fh = Math.min(3, Math.max(2, (bd.y1 - bd.y0) * 0.25)) * PS;
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(X + 4, Y + 6, w, h);
    x.fillStyle = GK.shade(roof, 0.75); x.fillRect(X, Y, w, h - fh + 2);
    x.fillStyle = roof; x.fillRect(X + 2, Y + 2, w - 4, h - fh - 2);
    if (bd.kind === 'house' || bd.kind === 'shrine') { x.fillStyle = GK.shade(roof, 1.15); x.fillRect(X + 2, Y + 2, w - 4, (h - fh) / 2 - 1); x.fillStyle = GK.shade(roof, 0.6); x.fillRect(X + 2, Y + (h - fh) / 2, w - 4, 1); for (let k = X + 4; k < X + w - 2; k += 4) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(k, Y + 2, 1, h - fh - 2); } }
    else { x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(X + 2, Y + 2, w - 4, 2); for (let i = 0; i < Math.floor(w / 40); i++) { x.fillStyle = '#8a8e92'; x.fillRect(X + 10 + i * 40, Y + 10, 14, 10); x.fillStyle = '#5a5e62'; x.fillRect(X + 11 + i * 40, Y + 11, 12, 2); } }
    // the front wall
    const fy = Y + h - fh; x.fillStyle = front; x.fillRect(X, fy, w, fh); x.fillStyle = GK.shade(front, 0.8); x.fillRect(X, fy, w, 2); x.fillStyle = GK.shade(front, 0.65); x.fillRect(X, Y + h - 2, w, 2);
    const glass = bd.kind === 'shop' || bd.kind === 'mall' || bd.kind === 'station';
    for (let k = X + 6; k < X + w - 10; k += glass ? 22 : 14) { x.fillStyle = '#4a5a6a'; x.fillRect(k, fy + 6, glass ? 18 : 8, fh - 14); x.fillStyle = 'rgba(180,220,255,0.55)'; x.fillRect(k + 1, fy + 7, glass ? 16 : 6, 3); }
    if (bd.door && bd.door[0] === bd.x0) { const DY = bd.door[1] * PS - oy; x.fillStyle = '#3a2a22'; x.fillRect(X, DY - PS + 2, 5, PS * 2 - 4); x.fillStyle = 'rgba(255,230,160,0.4)'; x.fillRect(X + 1, DY - PS + 4, 2, PS * 2 - 8); }
    else if (bd.door) { const DX = bd.door[0] * PS - ox, DW = bd.wide ? 2 * PS : PS; x.fillStyle = '#3a2a22'; x.fillRect(DX + 2, Y + h - fh + 6, DW - 4, fh - 6); x.fillStyle = 'rgba(255,230,160,0.35)'; x.fillRect(DX + 3, Y + h - fh + 7, DW - 6, 3); }
    if (bd.sign) { x.font = 'bold 9px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; const tw = x.measureText(bd.sign).width + 10, sx = X + w / 2 - tw / 2, sy = fy - 12; x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(sx + 2, sy + 2, tw, 13); x.fillStyle = bd.kind === 'shop' ? roof : '#f4efe4'; x.fillRect(sx, sy, tw, 13); x.fillStyle = bd.kind === 'shop' ? '#ffffff' : '#2a2a2a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(bd.sign, X + w / 2, sy + 7); }
    if (bd.home) { x.fillStyle = '#ffd84a'; x.fillRect(bd.door[0] * PS - ox + 4, Y + h - fh - 6, 8, 4); }
    if (bd.kanban) { // a vertical sign hanging off the front corner (tategata kanban)
      const K = bd.kanban, chars = [...K.text], kh = chars.length * 9 + 6, kx = K.side ? X + w - 12 : X + 3, ky = fy - kh + fh - 4;
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(kx + 2, ky + 2, 10, kh); x.fillStyle = '#1a1a22'; x.fillRect(kx - 1, ky - 1, 12, kh + 2); x.fillStyle = K.col; x.fillRect(kx, ky, 10, kh);
      x.fillStyle = '#16161c'; x.font = 'bold 8px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; chars.forEach((c, i) => x.fillText(c, kx + 5, ky + 7 + i * 9));
      if (!bd.door) { x.fillStyle = '#3a3a40'; x.fillRect(X + w / 2 - 5, Y + h - 10, 10, 8); x.fillStyle = 'rgba(255,230,160,0.35)'; x.fillRect(X + w / 2 - 4, Y + h - 9, 8, 2); }
    }
    if (bd.lanterns) for (let k = 0; k < 2; k++) { const lx = X + w / 2 - 14 + k * 24, ly = Y + h - 12; x.fillStyle = '#2a1a1a'; x.fillRect(lx + 2, ly - 2, 1, 2); x.fillStyle = '#d82a2a'; x.fillRect(lx, ly, 6, 8); x.fillStyle = '#ffd8a0'; x.fillRect(lx + 1, ly + 3, 4, 1); }
  }
  const rr = (x, X, Y, w, h, col, edge) => { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(Math.round(X) + 1, Math.round(Y) + 2, Math.round(w) + 2, Math.round(h) + 2); x.fillStyle = edge || 'rgba(0,0,0,0.45)'; x.fillRect(Math.round(X) - 1, Math.round(Y) - 1, Math.round(w) + 2, Math.round(h) + 2); x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
  function courtLines(x, X, Y, w, h, full, paint) {
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1; x.strokeRect(X + 0.5, Y + 0.5, w, h);
    if (full) { x.beginPath(); x.moveTo(X + w / 2 + 0.5, Y); x.lineTo(X + w / 2 + 0.5, Y + h); x.stroke(); x.beginPath(); x.arc(X + w / 2, Y + h / 2, 1.8 * PS, 0, 7); x.stroke(); }
    const keys = full ? [[X, 1], [X + w, -1]] : [[X, 1]];
    for (const [kx, d] of keys) { x.fillStyle = paint || 'rgba(184,35,47,0.5)'; const kw = 5.8 * PS, kh = 4.9 * PS; x.fillRect(d > 0 ? kx : kx - kw, Y + h / 2 - kh / 2, kw, kh); x.strokeRect((d > 0 ? kx : kx - kw) + 0.5, Y + h / 2 - kh / 2 + 0.5, kw, kh); x.beginPath(); x.arc(kx + d * 1.6 * PS, Y + h / 2, 6.75 * PS, d > 0 ? -1.35 : Math.PI - 1.35, d > 0 ? 1.35 : Math.PI + 1.35); x.stroke(); }
  }
  function drawObj(x, o, ox, oy) {
    const X = o.x * PS - ox, Y = o.y * PS - oy, w = o.w * PS, h = o.h * PS;
    switch (o.type) {
      case 'tree': break; // drawn live (people walk under the canopies)
      case 'bench': rr(x, X, Y + 2, w, 6, '#a87848'); x.fillStyle = '#7a5430'; x.fillRect(X, Y + 4, w, 1); x.fillRect(X + 2, Y + 8, 2, 4); x.fillRect(X + w - 4, Y + 8, 2, 4); break;
      case 'fountain': x.fillStyle = '#b8b4ac'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, w / 2, 0, 7); x.fill(); x.fillStyle = '#4a9ae8'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, w / 2 - 5, 0, 7); x.fill(); x.fillStyle = '#d8d4cc'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, 6, 0, 7); x.fill(); x.fillStyle = '#c8e8ff'; x.fillRect(X + w / 2 - 1, Y + h / 2 - 6, 2, 6); break;
      case 'vending': rr(x, X + 1, Y, w - 2, h, o.col || '#c8202c'); x.fillStyle = '#e8f4ff'; x.fillRect(X + 3, Y + 2, w - 6, 5); x.fillStyle = '#222'; x.fillRect(X + 3, Y + h - 4, w - 6, 2); break;
      case 'gatepost': rr(x, X, Y, w, h, '#8a8a84'); break;
      case 'gatesign': x.fillStyle = '#e8e2d6'; x.fillRect(X, Y, w, 10); x.fillStyle = '#2a2a2a'; x.font = 'bold 8px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('誠凛高校', X + w / 2, Y + 5); break;
      case 'flagpole': x.fillStyle = '#c8c8c8'; x.fillRect(X + 2, Y - 30, 2, 36); x.fillStyle = '#fff'; x.fillRect(X + 4, Y - 30, 12, 8); x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + 10, Y - 26, 2.4, 0, 7); x.fill(); break;
      case 'bikes': x.fillStyle = '#7a7a80'; x.fillRect(X + 4, Y, 2, h); for (let k = 0; k < 3; k++) { x.strokeStyle = '#2a2a30'; x.beginPath(); x.arc(X + 5, Y + 7 + k * 15, 5, 0, 7); x.stroke(); } break;
      case 'lane': for (let k = 0; k < h; k += 4) { x.fillStyle = (k / 4) % 2 ? '#e8202c' : '#ffffff'; x.fillRect(X, Y + k, 1, 2); } break;
      case 'block': rr(x, X, Y, w, h, '#e8e4dc'); x.fillStyle = '#2a6ae8'; x.fillRect(X + 3, Y + 2, w - 6, 3); break;
      case 'lifeguard': x.fillStyle = '#e8e4dc'; x.fillRect(X, Y + 4, 2, h - 4); x.fillRect(X + w - 2, Y + 4, 2, h - 4); rr(x, X, Y, w, 7, '#f4f4f4'); x.fillStyle = '#c8202c'; x.fillRect(X + 2, Y + 1, w - 4, 2); break;
      case 'shower': for (let k = 0; k < w; k += 16) { x.fillStyle = '#9aa0a8'; x.fillRect(X + k + 6, Y, 3, 9); x.fillStyle = 'rgba(160,210,255,0.5)'; x.fillRect(X + k + 4, Y + 9, 7, 2); } break;
      case 'deckchair': rr(x, X, Y, w, h, '#f4f0e8'); x.fillStyle = '#2a8ad8'; for (let k = 2; k < w; k += 4) x.fillRect(X + k, Y + 1, 2, h - 2); break;
      case 'board': x.fillStyle = '#1a4a2a'; x.fillRect(X, Y, w, 6); x.fillStyle = '#8a6a3a'; x.fillRect(X, Y + 6, w, 1); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(X + 8, Y + 2, 12, 1); x.fillRect(X + 24, Y + 3, 8, 1); break;
      case 'tdesk': rr(x, X, Y, w, h, '#a87848'); break;
      case 'desk': rr(x, X, Y, w, h * 0.7, '#d8b888'); x.fillStyle = '#8a8a90'; x.fillRect(X + 2, Y + h * 0.7, 2, 4); x.fillStyle = '#6a6a70'; x.fillRect(X + 3, Y + h * 0.7 + 4, w - 6, 3); break;
      case 'lockers': rr(x, X, Y, w, h, '#8a9aa8'); x.fillStyle = 'rgba(0,0,0,0.25)'; if (w > h) for (let k = 0; k < w; k += 5) x.fillRect(X + k, Y, 1, h); else for (let k = 0; k < h; k += 5) x.fillRect(X, Y + k, w, 1); break;
      case 'shelf': rr(x, X, Y, w, h, '#7a5430'); for (let k = 2; k < w - 2; k += 3) { x.fillStyle = ['#c8202c', '#2a6ae8', '#e8b830', '#3aa86a', '#e8e4dc'][(k / 3 | 0) % 5]; x.fillRect(X + k, Y + 2, 2, Math.max(4, h - 4)); } break;
      case 'coffee': rr(x, X + 3, Y + 3, 10, 10, '#4a4a4a'); break;
      case 'bigdesk': rr(x, X, Y, w, h, '#6a4020'); x.fillStyle = '#2a6a3a'; x.fillRect(X + 4, Y + 3, w - 8, h - 6); break;
      case 'sofa': rr(x, X, Y, w, h, o.col || '#7a2a30'); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(X + 2, Y + 2, w - 4, 3); break;
      case 'trophy': rr(x, X, Y, w, h, '#5a3a20'); for (let k = 4; k < h; k += 10) { x.fillStyle = '#e8c040'; x.fillRect(X + 5, Y + k, 6, 6); } break;
      case 'flag': x.fillStyle = '#fff'; x.fillRect(X, Y, 10, 7); x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + 5, Y + 3.5, 2, 0, 7); x.fill(); break;
      case 'stall': rr(x, X, Y, w, h, o.col, 'rgba(0,0,0,0.35)'); x.fillStyle = '#f4f4f4'; x.fillRect(X + 4, Y + 6, w - 8, 10); break;
      case 'urinal': rr(x, X, Y, w, h, '#f4f4f4'); break;
      case 'sink': rr(x, X, Y, w, h, '#e8eef4'); x.fillStyle = '#9ab'; x.fillRect(X + 5, Y + 2, 6, 3); break;
      case 'mirror': x.fillStyle = '#c8e4f4'; x.fillRect(X, Y, w, 4); break;
      case 'getabako': rr(x, X, Y, w, h, '#b8a888'); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < w; k += 4) x.fillRect(X + k, Y, 1, h); break;
      case 'umbrella': x.fillStyle = '#2a6ae8'; x.fillRect(X + 3, Y + 2, 3, 10); x.fillStyle = '#c8202c'; x.fillRect(X + 8, Y + 3, 3, 9); break;
      case 'notice': x.fillStyle = '#8a6a3a'; x.fillRect(X, Y, w, 4); x.fillStyle = '#fff'; x.fillRect(X + 3, Y, 5, 4); x.fillRect(X + 12, Y, 6, 4); break;
      case 'bed': rr(x, X, Y, w, h, '#f4f4f0'); x.fillStyle = o.col || '#c8d8e8'; x.fillRect(X + 1, Y + 8, w - 2, h - 9); x.fillStyle = '#ffffff'; x.fillRect(X + 3, Y + 2, w - 6, 5); break;
      case 'curtain': x.fillStyle = 'rgba(150,210,170,0.8)'; x.fillRect(X, Y, 3, h); break;
      case 'cabinet': rr(x, X, Y, w, h, '#e8e8ec'); x.fillStyle = '#c8202c'; x.fillRect(X + 3, Y + 3, 4, 4); break;
      case 'table': rr(x, X, Y, w, h, '#d8c8a8'); break;
      case 'table2': rr(x, X, Y, w, h, o.col || '#d8c8a8'); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(X + 2, Y + 2, w - 4, 2); break;
      case 'counter': rr(x, X, Y, w, h, o.col || '#9a9a98'); x.fillStyle = '#e8e4dc'; x.fillRect(X, Y, w, 3); break;
      case 'steps': break;
      case 'court2': x.fillStyle = o.floor || '#e0b478'; x.fillRect(X, Y, w, h); for (let k = 0; k < h; k += 3) { x.fillStyle = 'rgba(120,70,20,0.08)'; x.fillRect(X, Y + k, w, 1); } courtLines(x, X, Y, w, h, true, o.paint); x.fillStyle = o.paint || 'rgba(200,32,44,0.55)'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, 1.8 * PS, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.font = 'bold 18px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.crest || '誠', X + w / 2, Y + h / 2 + 1); break;
      case 'court3': courtLines(x, X, Y, w, h, true); break;
      case 'court4': x.strokeStyle = 'rgba(255,255,255,0.85)'; x.strokeRect(X + 0.5, Y + 0.5, w, h); x.fillStyle = 'rgba(232,184,48,0.35)'; x.fillRect(X + w / 2 - 2.45 * PS, Y, 4.9 * PS, 5.8 * PS); x.beginPath(); x.arc(X + w / 2, Y + 1.6 * PS, 6.75 * PS, 0.15, Math.PI - 0.15); x.stroke(); break;
      case 'hoopW': case 'hoopE': rr(x, X, Y, w, h, '#e8eef4'); x.strokeStyle = '#ee6a22'; x.beginPath(); x.arc(o.type === 'hoopW' ? X + w + 5 : X - 5, Y + h / 2, 4.5, 0, 7); x.stroke(); break;
      case 'hoopN': rr(x, X, Y, w, h, '#e8eef4'); x.strokeStyle = '#ee6a22'; x.beginPath(); x.arc(X + w / 2, Y + h + 5, 4.5, 0, 7); x.stroke(); break;
      case 'bleach': rr(x, X, Y, w, h, '#6a5040'); for (let k = 0; k < h; k += 6) { x.fillStyle = '#8a6a50'; x.fillRect(X, Y + k, w, 2); } break;
      case 'benchrow': rr(x, X, Y, w, h, '#3a3a44'); break;
      case 'scorer': rr(x, X, Y, w, h, '#20242c'); x.fillStyle = '#e8b830'; x.fillRect(X + 4, Y + 3, w - 8, 2); break;
      case 'cart': rr(x, X, Y, w, h, '#7a7a80'); for (let k = 0; k < 4; k++) { x.fillStyle = '#e87a2a'; x.beginPath(); x.arc(X + 4 + (k % 2) * 8, Y + 5 + Math.floor(k / 2) * 9, 3.5, 0, 7); x.fill(); } break;
      case 'mats': rr(x, X, Y, w, h, '#2a5aa8'); break;
      case 'banner': x.fillStyle = o.col || '#c8202c'; x.fillRect(X, Y, w, 11); x.fillStyle = '#fff'; x.font = 'bold 8px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.text || '', X + w / 2, Y + 6); break;
      case 'stage': rr(x, X, Y, w, h, '#7a3a30'); x.fillStyle = '#b82a30'; x.fillRect(X, Y, w, 6); break;
      case 'kamiza': rr(x, X, Y, w, h, '#6a4020'); x.fillStyle = '#e8e4dc'; x.fillRect(X + w / 2 - 6, Y + 2, 12, 5); break;
      case 'rack': rr(x, X, Y, w, h, '#5a3a20'); x.fillStyle = '#c8b888'; for (let k = 4; k < h; k += 8) x.fillRect(X + 1, Y + k, 6, 2); break;
      case 'easel': x.fillStyle = '#8a6a3a'; x.fillRect(X + 6, Y, 2, h); x.fillStyle = '#fff'; x.fillRect(X + 2, Y + 1, 10, 8); x.fillStyle = ['#e8202c', '#2a6ae8', '#3aa86a'][Math.floor(X) % 3 < 0 ? 0 : Math.floor(X) % 3]; x.fillRect(X + 4, Y + 3, 5, 3); break;
      case 'kettle': rr(x, X, Y, w, h, '#c8c8c8'); break;
      case 'bench2': rr(x, X, Y, w, h, '#2a2a30'); x.fillStyle = '#c8c8c8'; x.fillRect(X + 4, Y + 4, 6, 4); x.fillRect(X + w - 10, Y + 4, 6, 4); break;
      case 'skeleton': x.fillStyle = '#f4f0e4'; x.fillRect(X + 4, Y, 4, 4); x.fillRect(X + 5, Y + 4, 2, 6); x.fillRect(X + 2, Y + 5, 8, 1); break;
      case 'piano': rr(x, X, Y, w, h, '#151515'); x.fillStyle = '#f4f4f4'; x.fillRect(X + 2, Y + 2, w - 4, 4); x.fillStyle = '#151515'; for (let k = 4; k < w - 4; k += 4) x.fillRect(X + k, Y + 2, 1, 3); break;
      case 'chair': rr(x, X, Y, w, h, '#6a6a72'); break;
      case 'drums': x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + 8, Y + 10, 7, 0, 7); x.fill(); x.fillStyle = '#e8e8e8'; x.beginPath(); x.arc(X + 19, Y + 6, 5, 0, 7); x.fill(); break;
      case 'tank': rr(x, X, Y, w, h, '#b8bcc0'); x.fillStyle = '#9aa0a4'; for (let k = 0; k < w; k += 6) x.fillRect(X + k, Y, 2, h); break;
      case 'vent': rr(x, X, Y, w, h, '#8a8e92'); x.fillStyle = '#5a5e62'; for (let k = 3; k < h; k += 4) x.fillRect(X + 2, Y + k, w - 4, 1); break;
      case 'planter': rr(x, X, Y, w, h, '#7a5a3a'); x.fillStyle = '#3a8a3a'; for (let k = 2; k < w; k += 5) x.fillRect(X + k, Y - 3, 4, 5); x.fillStyle = '#f8a8c8'; x.fillRect(X + 3, Y - 3, 2, 2); break;
      case 'door': x.fillStyle = '#6a7078'; x.fillRect(X + 4, Y, 6, h); break;
      case 'closet': rr(x, X, Y, w, h, '#a8885a'); x.fillStyle = '#6a4a2a'; x.fillRect(X + w / 2, Y, 1, h); break;
      case 'poster': x.fillStyle = '#1a1a2a'; x.fillRect(X, Y, w, h); x.fillStyle = '#e86a2a'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, 4, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(X + 2, Y + h - 3, w - 4, 1); break;
      case 'rug': x.fillStyle = 'rgba(200,80,60,0.45)'; x.fillRect(X, Y, w, h); x.strokeStyle = 'rgba(255,230,180,0.5)'; x.strokeRect(X + 2.5, Y + 2.5, w - 5, h - 5); break;
      case 'ball': x.fillStyle = '#e87a2a'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, 4, 0, 7); x.fill(); x.strokeStyle = '#3a1a0a'; x.beginPath(); x.moveTo(X + w / 2 - 4, Y + h / 2); x.lineTo(X + w / 2 + 4, Y + h / 2); x.stroke(); break;
      case 'tv': rr(x, X, Y, w, h, '#151518'); x.fillStyle = '#2a4a6a'; x.fillRect(X + 2, Y + 1, w - 4, h - 2); break;
      case 'lowtable': rr(x, X, Y, w, h, '#a87848'); break;
      case 'fridge': rr(x, X, Y, w, h, '#e8eef4'); x.fillStyle = '#9aa'; x.fillRect(X + w - 4, Y + 3, 1, 6); break;
      case 'tub': rr(x, X, Y, w, h, '#f4f8fc'); x.fillStyle = '#9ad0f0'; x.fillRect(X + 3, Y + 3, w - 6, h - 6); break;
      case 'menuboard': x.fillStyle = '#1a1a1a'; x.fillRect(X, Y, w, 11); x.fillStyle = '#e8b830'; x.font = 'bold 7px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.text || 'BURGER · SHAKE · FRIES', X + w / 2, Y + 6); break;
      case 'breadrack': for (let k = 2; k < w - 4; k += 7) { x.fillStyle = ['#d89a4a', '#e8c070', '#c8783a'][(k / 7 | 0) % 3]; x.fillRect(X + k, Y + 1, 5, 4); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(X + k + 1, Y + 1, 3, 1); } break;
      case 'ticket': rr(x, X, Y, w, h, o.col || '#2a6ae8'); x.fillStyle = '#e8f4ff'; x.fillRect(X + 3, Y + 2, w - 6, 4); x.fillStyle = '#e8b830'; for (let k = 0; k < 3; k++) x.fillRect(X + 3 + k * 5, Y + 8, 3, 2); break;
      case 'gondola': rr(x, X, Y, w, h, '#e8e4dc'); for (let k = 3; k < h; k += 5) { x.fillStyle = ['#c8202c', '#2a6ae8', '#e8b830', '#3aa86a'][(k / 5 | 0) % 4]; x.fillRect(X + 2, Y + k, w - 4, 3); } break;
      case 'fridge2': rr(x, X, Y, w, h, '#c8e4f4'); for (let k = 2; k < w; k += 7) { x.fillStyle = ['#e8202c', '#3aa86a', '#f4f4f4', '#e8b830'][(k / 7 | 0) % 4]; x.fillRect(X + k, Y + 3, 4, h - 6); } break;
      case 'magazine': rr(x, X, Y, w, h, '#d8d0c0'); break;
      case 'ktv': rr(x, X, Y, w, h, '#151518'); x.fillStyle = '#7a3aff'; x.fillRect(X + 1, Y + 2, w - 2, h - 4); break;
      case 'stool': x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, 3.5, 0, 7); x.fill(); break;
      case 'noren': for (let k = 0; k < w; k += 8) { x.fillStyle = '#1a2a5a'; x.fillRect(X + k, Y, 7, 8); } x.fillStyle = '#fff'; x.font = 'bold 7px sans-serif'; x.textAlign = 'center'; x.fillText('ら', X + w / 2, Y + 6); break;
      case 'cabinet2': rr(x, X, Y, w, h, o.col || '#2a6ae8'); x.fillStyle = '#151518'; x.fillRect(X + 3, Y + 3, w - 6, 6); x.fillStyle = 'rgba(120,255,200,0.5)'; x.fillRect(X + 4, Y + 4, w - 8, 3); break;
      case 'hoopgame': rr(x, X, Y, w, h, '#2a2a30'); x.strokeStyle = '#ee6a22'; x.beginPath(); x.arc(X + w / 2, Y + 6, 4, 0, 7); x.stroke(); x.fillStyle = '#e8b830'; x.fillRect(X + 2, Y + h - 6, w - 4, 3); break;
      case 'crane': rr(x, X, Y, w, h, '#f8a8c8'); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(X + 3, Y + 3, w - 6, h - 8); break;
      case 'shoerack': rr(x, X, Y, w, h, '#5a4a3a'); for (let k = 2; k < w; k += 6) { x.fillStyle = ['#f4f4f4', '#c8202c', '#2a2a30'][(k / 6 | 0) % 3]; x.fillRect(X + k, Y + 2, 4, h - 4); } break;
      case 'ballbin': rr(x, X, Y, w, h, '#4a4a50'); for (let k = 0; k < 4; k++) { x.fillStyle = '#e87a2a'; x.beginPath(); x.arc(X + 5 + (k % 2) * 9, Y + 5 + Math.floor(k / 2) * 9, 3.5, 0, 7); x.fill(); } break;
      case 'rack2': rr(x, X, Y, w, h, '#8a8a90'); break;
      case 'plant': x.fillStyle = '#7a5a3a'; x.fillRect(X + 2, Y + 4, w - 4, h - 4); x.fillStyle = '#3a8a3a'; x.beginPath(); x.arc(X + w / 2, Y + 3, 5, 0, 7); x.fill(); break;
      case 'window2': x.fillStyle = '#9ac0e0'; x.fillRect(X, Y, w, 10); x.fillStyle = '#fff'; x.fillRect(X + w / 2, Y, 1, 10); break;
      case 'hedge2': x.fillStyle = '#2f6a2a'; x.fillRect(X, Y, w, h + 4); x.fillStyle = '#4a8a3a'; x.fillRect(X, Y, w, 3); break;
      case 'mailbox': rr(x, X, Y, w, h, '#c8202c'); break;
      case 'clock': x.fillStyle = '#8a8a8a'; x.fillRect(X + 6, Y - 20, 3, 26); x.fillStyle = '#f4f0e4'; x.beginPath(); x.arc(X + 7.5, Y - 22, 6, 0, 7); x.fill(); x.strokeStyle = '#2a2a2a'; x.stroke(); break;
      case 'busstop': rr(x, X, Y, w, h, '#2a6ae8'); x.fillStyle = '#fff'; x.fillRect(X + 3, Y + 3, 10, 6); break;
      case 'taxi': case 'car': case 'ambulance': { const col = o.type === 'taxi' ? '#e8b830' : o.type === 'ambulance' ? '#f4f4f4' : o.col; const vert = h > w; rr(x, X, Y, w, h, col); x.fillStyle = 'rgba(40,60,80,0.7)'; if (vert) { x.fillRect(X + 3, Y + 6, w - 6, 8); x.fillRect(X + 3, Y + h - 12, w - 6, 6); } else { x.fillRect(X + 6, Y + 3, 10, h - 6); x.fillRect(X + w - 14, Y + 3, 8, h - 6); } if (o.type === 'ambulance') { x.fillStyle = '#c8202c'; x.fillRect(X + w / 2 - 1, Y + 2, 3, h - 4); } break; }
      case 'arcadeRoof': x.fillStyle = 'rgba(255,240,200,0.12)'; x.fillRect(X, Y, w, h); for (let k = 0; k < w; k += 32) { x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(X + k, Y, 2, h); } for (let k = 16; k < w; k += 48) { x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + k, Y + h / 2, 4, 0, 7); x.fill(); x.fillStyle = '#fff2c8'; x.fillRect(X + k - 1, Y + h / 2 - 1, 2, 2); } break;
      case 'fence2': x.fillStyle = 'rgba(160,170,170,0.8)'; for (let k = 0; k < w; k += 3) x.fillRect(X + k, Y - 8, 1, 10); x.fillRect(X, Y - 8, w, 1); break;
      case 'torii': x.fillStyle = '#c8202c'; x.fillRect(X, Y, w, 4); x.fillRect(X + 4, Y - 2, w - 8, 3); x.fillRect(X + 8, Y + 4, 4, 14); x.fillRect(X + w - 12, Y + 4, 4, 14); break;
      case 'lantern': rr(x, X, Y, w, h, '#a8a8a0'); x.fillStyle = '#ffe8a0'; x.fillRect(X + 4, Y + 3, w - 8, 4); break;
      case 'saisen': rr(x, X, Y, w, h, '#6a4020'); x.fillStyle = '#e8c040'; x.fillRect(X + 4, Y + 3, w - 8, 2); break;
      case 'lamp': x.fillStyle = '#4a4a52'; x.fillRect(X + 2, Y - 22, 2, 26); x.fillStyle = '#f4f0d0'; x.fillRect(X, Y - 24, 6, 3); break;
      case 'yatai': { rr(x, X, Y + 6, w, h - 6, '#a87848'); for (let k = 0; k < w; k += 6) { x.fillStyle = (k / 6) % 2 ? '#f4f4f4' : '#c8202c'; x.fillRect(X + k, Y, 6, 8); } x.font = 'bold 7px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff8e0'; x.fillRect(X + 4, Y + 10, w - 8, 9); x.fillStyle = '#1a1a1a'; x.fillText(o.text || '', X + w / 2, Y + 15); x.fillStyle = '#d82a2a'; x.fillRect(X - 3, Y + 2, 4, 6); x.fillRect(X + w - 1, Y + 2, 4, 6); break; }
      case 'tennis': { x.fillStyle = '#3a8a5a'; x.fillRect(X - 8, Y - 8, w + 16, h + 16); x.fillStyle = '#2f7a9a'; x.fillRect(X, Y, w, h); x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 1; x.strokeRect(X + 0.5, Y + 0.5, w, h); const sx = w * 0.125; x.beginPath(); x.moveTo(X + sx, Y); x.lineTo(X + sx, Y + h); x.moveTo(X + w - sx, Y); x.lineTo(X + w - sx, Y + h); x.moveTo(X + sx, Y + h * 0.23); x.lineTo(X + w - sx, Y + h * 0.23); x.moveTo(X + sx, Y + h * 0.77); x.lineTo(X + w - sx, Y + h * 0.77); x.moveTo(X + w / 2, Y + h * 0.23); x.lineTo(X + w / 2, Y + h * 0.77); x.stroke(); x.fillStyle = '#e8e8e8'; x.fillRect(X - 6, Y + h / 2 - 1, w + 12, 2); x.fillStyle = '#4a4a4a'; x.fillRect(X - 7, Y + h / 2 - 4, 2, 6); x.fillRect(X + w + 5, Y + h / 2 - 4, 2, 6); break; }
      case 'pole': x.fillStyle = '#8a8478'; x.fillRect(X + 2, Y - 40, 3, 44); x.fillStyle = '#6a6458'; x.fillRect(X - 4, Y - 36, 15, 2); x.fillRect(X - 2, Y - 30, 11, 2); x.fillStyle = '#5a5e62'; x.fillRect(X + 5, Y - 26, 5, 6); x.fillStyle = '#e8d040'; x.fillRect(X + 2, Y - 6, 3, 1); x.fillStyle = '#1a1a1a'; x.fillRect(X + 2, Y - 5, 3, 1); break;
      case 'scramble': { // diagonal zebras across the intersection + the usual ones around it
        x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.strokeStyle = 'rgba(240,240,240,0.85)'; x.lineWidth = 5; x.setLineDash([4, 5]);
        x.beginPath(); x.moveTo(X + 6, Y + 6); x.lineTo(X + w - 6, Y + h - 6); x.moveTo(X + w - 6, Y + 6); x.lineTo(X + 6, Y + h - 6); x.stroke(); x.setLineDash([]); x.restore(); break; }
      case 'bigscreen': { rr(x, X, Y - 18, w, h + 6, '#1a1a22'); x.fillStyle = '#2a3a6a'; x.fillRect(X + 3, Y - 15, w - 6, h); x.fillStyle = '#ff3a6a'; x.fillRect(X + 6, Y - 12, w * 0.3, h - 6); x.fillStyle = '#3ae8ff'; x.font = 'bold 8px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WINTER CUP · 誠凛', X + w * 0.62, Y - 15 + h / 2); break; }
    }
  }
  // which objects are drawn live (they stand up over people)
  const LIVE = new Set(['tree', 'lamp', 'flagpole', 'clock', 'torii', 'pole']);
  WD.isLive = (o) => LIVE.has(o.type);
  // ---------------------------------------------------------------- the map image: whole (small maps) or in chunks (the town)
  const CH = 32;
  function renderRect(m, tx0, ty0, tx1, ty1) {
    const [c, x] = GK.sprites.mk((tx1 - tx0) * PS, (ty1 - ty0) * PS), ox = tx0 * PS, oy = ty0 * PS;
    for (let ty = ty0; ty < ty1; ty++) for (let tx = tx0; tx < tx1; tx++) drawTile(x, m, tx, ty, tx * PS - ox, ty * PS - oy);
    for (let ty = ty0; ty < ty1; ty++) for (let tx = tx0; tx < tx1; tx++) drawWall(x, m, tx, ty, tx * PS - ox, ty * PS - oy);
    for (let ty = Math.max(1, ty0); ty < ty1; ty++) for (let tx = tx0; tx < tx1; tx++) shadows(x, m, tx, ty, tx * PS - ox, ty * PS - oy);
    for (const bd of m.buildings) if (bd.x1 > tx0 && bd.x0 < tx1 && bd.y1 > ty0 && bd.y0 < ty1) drawBuilding(x, bd, ox, oy);
    for (const o of m.obj) if (!LIVE.has(o.type) && o.x + o.w + 2 > tx0 && o.x - 2 < tx1 && o.y + o.h + 2 > ty0 && o.y - 3 < ty1) drawObj(x, o, ox, oy);
    if (m.id !== 'town') { x.font = 'bold 7px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const sp of m.spots) if (sp.type !== 'area' && sp.type !== 'hall' && sp.type !== 'building' && sp.type !== 'court' && sp.x1 - sp.x0 < 40) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillText(sp.name.toUpperCase(), ((sp.x0 + sp.x1) / 2) * PS - ox, (sp.y0 + 1.6) * PS - oy); } }
    return c;
  }
  WD.draw = function (ctx, m, cx, cy, BW, BH) {
    if (!m.chunked) { if (!m.img) m.img = renderRect(m, 0, 0, m.W, m.H); ctx.drawImage(m.img, Math.round(cx), Math.round(cy), BW, BH, 0, 0, BW, BH); return; }
    m.chunks = m.chunks || new Map();
    const c0 = Math.floor(cx / (CH * PS)), r0 = Math.floor(cy / (CH * PS)), c1 = Math.floor((cx + BW) / (CH * PS)), r1 = Math.floor((cy + BH) / (CH * PS));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (c < 0 || r < 0 || c * CH >= m.W || r * CH >= m.H) continue;
      const k = r * 100 + c; let img = m.chunks.get(k);
      if (!img) { img = renderRect(m, c * CH, r * CH, Math.min(m.W, (c + 1) * CH), Math.min(m.H, (r + 1) * CH)); m.chunks.set(k, img); if (m.chunks.size > 24) m.chunks.delete(m.chunks.keys().next().value); }
      else { m.chunks.delete(k); m.chunks.set(k, img); }
      ctx.drawImage(img, Math.round(c * CH * PS - cx), Math.round(r * CH * PS - cy));
    }
  };
  WD.drawTree = function (x, o, sx, sy) { // a live tree: trunk + canopy (pink sakura or green)
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(sx + 8, sy + 14, 14, 6, 0, 0, 7); x.fill();
    x.fillStyle = '#6a4a2a'; x.fillRect(sx + 6, sy - 4, 5, 18);
    const c1 = o.pink ? '#f0a8c0' : '#3f8a3a', c2 = o.pink ? '#f8c8d8' : '#5aa84a', c3 = o.pink ? '#d8809a' : '#2f6a2a', c0 = o.pink ? '#a85a70' : '#1f4a1f';
    const blobs = [[8, -12, 16], [-2, -10, 9], [18, -9, 9], [8, -24, 10], [0, -20, 8], [16, -20, 8]];
    x.fillStyle = c0; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(sx + bx, sy + by, r + 1, 0, 7); x.fill(); }
    x.fillStyle = c3; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(sx + bx, sy + by, r, 0, 7); x.fill(); }
    x.fillStyle = c1; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(sx + bx - 2, sy + by - 2, r * 0.72, 0, 7); x.fill(); }
    x.fillStyle = c2; x.beginPath(); x.arc(sx + 2, sy - 22, 5, 0, 7); x.fill(); x.beginPath(); x.arc(sx + 12, sy - 15, 4, 0, 7); x.fill();
    if (o.pink) { x.fillStyle = '#fff0f4'; for (let k = 0; k < 6; k++) x.fillRect(sx - 4 + ((k * 7 + o.x * 3) % 22), sy - 26 + ((k * 5 + o.y * 3) % 20), 1, 1); }
  };
  WD.drawLive = function (x, o, sx, sy, night) {
    if (o.type === 'tree') return WD.drawTree(x, o, sx, sy);
    if (o.type === 'lamp') { x.fillStyle = '#4a4a52'; x.fillRect(sx + 2, sy - 22, 2, 26); x.fillStyle = night ? '#fff2b0' : '#e8e4d0'; x.fillRect(sx, sy - 24, 6, 3); return; }
    drawObj(x, o, o.x * PS - sx, o.y * PS - sy);
  };

  // ================================================================ Tokyo overhead: the wires between the poles (drawn over people)
  WD.overlay = function (x, m, cx, cy, BW, BH) {
    if (!m.wires) return;
    x.strokeStyle = 'rgba(18,18,22,0.7)'; x.lineWidth = 1;
    for (const [x0, y0, x1, y1] of m.wires) {
      const X0 = x0 * PS - cx + 3, X1 = x1 * PS - cx + 3, Y0 = y0 * PS - cy, Y1 = y1 * PS - cy;
      if (Math.max(X0, X1) < -20 || Math.min(X0, X1) > BW + 20 || Math.max(Y0, Y1) < -60 || Math.min(Y0, Y1) > BH + 60) continue;
      for (const [dy, sag] of [[-35, 7], [-29, 9], [-24, 5]]) { x.beginPath(); x.moveTo(X0, Y0 + dy); x.quadraticCurveTo((X0 + X1) / 2, (Y0 + Y1) / 2 + dy + sag, X1, Y1 + dy); x.stroke(); }
    }
  };
  // ================================================================ traffic: cars on every lane (they drive on the left and stop for
  // you), and the train along the line at the top of the map
  const TR = (WD.traffic = { cars: [], lanes: [], train: null, trainT: 12 });
  TR.init = function () {
    if (TR.lanes.length) return;
    const R = GK.seeded(77), COLS = ['#f4f4f4', '#2a2a30', '#c8c8cc', '#c8202c', '#2a4a8a', '#8a8a90', '#f4f4f4', '#3a5a3a'];
    for (const [y, x0, x1] of ROADS_H) { TR.lanes.push({ h: true, dir: 1, c: y + 2.6, a: x0, b: x1 }); TR.lanes.push({ h: true, dir: -1, c: y + 5.4, a: x0, b: x1 }); }
    for (const [x, y0, y1] of ROADS_V) { TR.lanes.push({ h: false, dir: 1, c: x + 5.4, a: y0, b: y1 }); TR.lanes.push({ h: false, dir: -1, c: x + 2.6, a: y0, b: y1 }); }
    for (const L of TR.lanes) {
      const n = Math.max(1, Math.round((L.b - L.a) / 75));
      for (let i = 0; i < n; i++) {
        const r = R(), type = r < 0.16 ? 'taxi' : r < 0.24 ? 'truck' : r < 0.28 ? 'bus' : r < 0.33 ? 'bike' : 'car';
        TR.cars.push({ L, s: L.a + (L.b - L.a) * (i + R() * 0.6) / n, v: 0, vmax: type === 'bike' ? 7 : type === 'bus' || type === 'truck' ? 8 : 10 + R() * 3, type, len: type === 'bus' ? 9 : type === 'truck' ? 6 : type === 'bike' ? 1.8 : 4.2, col: type === 'taxi' ? '#e8b830' : type === 'bus' ? '#3aa86a' : type === 'truck' ? '#e8e4dc' : COLS[Math.floor(R() * COLS.length)] });
      }
    }
  };
  const carXY = (c) => (c.L.h ? { x: c.s, y: c.L.c } : { x: c.L.c, y: c.s });
  TR.update = function (dt, me, people) {
    TR.init();
    const byLane = new Map(); for (const c of TR.cars) { if (!byLane.has(c.L)) byLane.set(c.L, []); byLane.get(c.L).push(c); }
    for (const [L, list] of byLane) {
      list.sort((a, b) => (a.s - b.s) * L.dir);
      for (let i = 0; i < list.length; i++) {
        const c = list[i], nxt = list[(i + 1) % list.length];
        let gap = nxt === c ? 1e9 : (nxt.s - c.s) * L.dir; if (gap < 0) gap += L.b - L.a;
        let want = c.vmax; if (gap < c.len / 2 + nxt.len / 2 + 3) want = Math.min(want, Math.max(0, nxt.v - 1)); else if (gap < 14) want = Math.min(want, nxt.v + 2);
        // stop for you (and for anyone standing right in the lane)
        const P = carXY(c), check = (q) => { const ahead = L.h ? (q.x - P.x) * L.dir : (q.y - P.y) * L.dir, side = L.h ? Math.abs(q.y - P.y) : Math.abs(q.x - P.x); return ahead > 0 && ahead < c.len / 2 + 4.5 && side < 1.5; };
        if (me && check(me)) { want = 0; if (c.v > 2 && !c.honkT) { c.honkT = 3; GK.emit('sfx', 'whistle'); } }
        if (people) for (const q of people) if (Math.abs(q.x - P.x) < 8 && Math.abs(q.y - P.y) < 8 && check(q)) { want = 0; break; }
        c.honkT = Math.max(0, (c.honkT || 0) - dt);
        c.v += GK.clamp(want - c.v, -9 * dt, 3 * dt);
        c.s += c.v * dt * L.dir;
        if (c.ttl != null) { c.ttl -= dt; if (c.ttl <= 0) c.dead = true; }
        if (L.dir > 0 && c.s > L.b + 4) c.s = L.a - 4; if (L.dir < 0 && c.s < L.a - 4) c.s = L.b + 4;
      }
    }
    if (TR.cars.some((c) => c.dead)) TR.cars = TR.cars.filter((c) => !c.dead);
    // the train: every so often, a long silver-and-green one
    if (TR.train) { TR.train.x += TR.train.v * dt; if (TR.train.x < -120 || TR.train.x > 440) TR.train = null; }
    else if ((TR.trainT -= dt) <= 0) { TR.trainT = GK.rand(25, 60); const dir = Math.random() < 0.5 ? 1 : -1; TR.train = { x: dir > 0 ? -100 : 420, v: dir * 22, y: dir > 0 ? 7.2 : 10.2, n: 6 }; if (me && me.y < 60) GK.emit('sfx', 'train'); }
  };
  TR.convoy = function (me) {
    TR.init();
    let best = null, bd = 1e9; for (const L of TR.lanes) { const d = L.h ? Math.abs(me.y - L.c) + (me.x < L.a || me.x > L.b ? 99 : 0) : Math.abs(me.x - L.c) + (me.y < L.a || me.y > L.b ? 99 : 0); if (d < bd) { bd = d; best = L; } }
    if (!best || bd > 30) return false;
    const pos = best.h ? me.x : me.y;
    for (let i = 0; i < 6; i++) TR.cars.push({ L: best, s: pos - best.dir * (40 + i * 5), v: 15, vmax: 16, type: 'boso', len: 2, col: ['#c8202c', '#7a3aff', '#e8b830', '#f4f4f4', '#3ae8ff', '#ff5a9a'][i], ttl: 14 });
    return true;
  };
  TR.draw = function (x, m, cx, cy, BW, BH, night) {
    if (m.id !== 'town') return;
    TR.init();
    for (const c of TR.cars) {
      const P = carXY(c), X = P.x * PS - cx, Y = P.y * PS - cy; if (X < -160 || X > BW + 160 || Y < -160 || Y > BH + 160) continue;
      const hz = c.L.h, Lw = c.len * PS, Wd = (c.type === 'bike' || c.type === 'boso' ? 0.7 : c.type === 'bus' || c.type === 'truck' ? 2.3 : 1.75) * PS, w = hz ? Lw : Wd, h = hz ? Wd : Lw, X0 = Math.round(X - w / 2), Y0 = Math.round(Y - h / 2);
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(X0 + 2, Y0 + 3, w, h);
      x.fillStyle = '#15151a'; x.fillRect(X0 - 1, Y0 - 1, w + 2, h + 2); x.fillStyle = c.col; x.fillRect(X0, Y0, w, h);
      const f = c.L.dir; // windscreens toward the front
      x.fillStyle = 'rgba(40,60,85,0.8)';
      if (c.type === 'boso') { x.fillStyle = '#16161c'; x.fillRect(X0 + (hz ? w / 2 - 3 : 0), Y0 + (hz ? 0 : h / 2 - 3), 6, 6); x.fillStyle = '#f4f4f4'; x.font = 'bold 7px sans-serif'; x.textAlign = 'center'; x.fillText('パラリラ♪', X, Y0 - 6); }
      else if (c.type === 'bike') { x.fillStyle = '#e8e4dc'; x.fillRect(X0 + (hz ? w / 2 - 2 : 1), Y0 + (hz ? 1 : h / 2 - 2), 4, 4); }
      else if (hz) { x.fillRect(f > 0 ? X0 + w - 18 : X0 + 6, Y0 + 3, 12, h - 6); if (c.type === 'car' || c.type === 'taxi') x.fillRect(f > 0 ? X0 + 6 : X0 + w - 14, Y0 + 3, 8, h - 6); if (c.type === 'bus') for (let k = 8; k < w - 20; k += 14) { x.fillStyle = 'rgba(200,230,255,0.6)'; x.fillRect(X0 + k, Y0 + 2, 10, 3); x.fillRect(X0 + k, Y0 + h - 5, 10, 3); } }
      else { x.fillRect(X0 + 3, f > 0 ? Y0 + h - 18 : Y0 + 6, w - 6, 12); if (c.type === 'car' || c.type === 'taxi') x.fillRect(X0 + 3, f > 0 ? Y0 + 6 : Y0 + h - 14, w - 6, 8); }
      if (c.type === 'taxi') { x.fillStyle = '#c8202c'; x.fillRect(Math.round(X) - 3, Math.round(Y) - 2, 6, 4); }
      if (night > 0.2) { x.fillStyle = `rgba(255,245,200,${0.7 * night})`; const hx = hz ? (f > 0 ? X0 + w : X0 - 3) : X0 + 2, hy = hz ? Y0 + 2 : (f > 0 ? Y0 + h : Y0 - 3); if (hz) { x.fillRect(hx, hy, 3, 3); x.fillRect(hx, Y0 + h - 5, 3, 3); } else { x.fillRect(hx, hy, 3, 3); x.fillRect(X0 + w - 5, hy, 3, 3); } }
    }
    const t = TR.train; if (t) {
      for (let k = 0; k < t.n; k++) {
        const X = (t.x - Math.sign(t.v) * k * 20.5) * PS - cx, Y = t.y * PS - cy - 12; if (X < -340 || X > BW + 20) continue;
        x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(X + 3, Y + 4, 20 * PS, 2.6 * PS); x.fillStyle = '#1a1a1e'; x.fillRect(X - 1, Y - 1, 20 * PS + 2, 2.6 * PS + 2);
        x.fillStyle = '#d8dce0'; x.fillRect(X, Y, 20 * PS, 2.6 * PS); x.fillStyle = '#3aa86a'; x.fillRect(X, Y + 2.6 * PS - 9, 20 * PS, 4);
        for (let w = 10; w < 20 * PS - 14; w += 22) { x.fillStyle = night > 0.3 ? 'rgba(255,240,190,0.85)' : 'rgba(60,90,120,0.8)'; x.fillRect(X + w, Y + 6, 14, 10); }
      }
    }
  };

  // ================================================================ the API
  WD.maps = {};
  WD.get = function (id) {
    let m = WD.maps[id]; if (m) return m;
    const D = DEFS[id]; if (!D) return null;
    m = D.build(); tidy(m); collision(m);
    Object.assign(m, { name: D.name, outdoor: !!D.outdoor, chunked: m.W * m.H > 20000 });
    WD.maps[id] = m; return m;
  };
  WD.solidAt = (m, x, y) => { const gx = Math.floor(x * m.G), gy = Math.floor(y * m.G); return gx < 0 || gy < 0 || gx >= m.GW || gy >= m.GH || m.solid[gy * m.GW + gx] === 1; };
  WD.spotAt = function (id, x, y) {
    const m = WD.get(id);
    for (const s of m.spots) if (s.type !== 'area' && x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) return (id === '2F' ? '2F · ' : '') + s.name;
    for (const s of m.spots) if (s.type === 'area' && x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) return s.name;
    return m.name;
  };
  WD.spotObj = function (id, x, y) { const m = WD.get(id); return m.spots.find((s) => s.type !== 'area' && x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) || m.spots.find((s) => s.type === 'area' && x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) || null; };
  const FOUND = {};
  WD.find = function (name) { if (name in FOUND) return FOUND[name]; for (const id of Object.keys(DEFS)) { const m = WD.get(id), s = m.spots.find((q) => q.name === name); if (s) return (FOUND[name] = { map: id, s }); } return (FOUND[name] = null); };
  WD.portalAt = (id, x, y) => WD.get(id).portals.find((p) => x >= p.r[0] && x < p.r[2] && y >= p.r[1] && y < p.r[3]);
  WD.freePoint = function (id, x0, y0, x1, y1, tries = 50) {
    const m = WD.get(id);
    for (let i = 0; i < tries; i++) { const x = GK.rand(x0 + 0.8, x1 - 0.8), y = GK.rand(y0 + 0.8, y1 - 0.8); if (!WD.solidAt(m, x, y) && !WD.solidAt(m, x + 0.3, y) && !WD.solidAt(m, x - 0.3, y) && !WD.solidAt(m, x, y + 0.3)) return { x, y }; }
    return WD.nearestFree(id, (x0 + x1) / 2, (y0 + y1) / 2);
  };
  WD.nearestFree = function (id, x, y) {
    const m = WD.get(id);
    for (let r = 0; r < 12; r += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!WD.solidAt(m, px, py)) return { x: px, y: py }; }
    return { x, y };
  };
  // A* (8-way) with a node cap so it can never hang; the target snaps to the nearest free cell
  WD.path = function (id, sx, sy, tx, ty, cap = 24000) {
    const m = WD.get(id), G = m.G, GW = m.GW, GH = m.GH;
    if (WD.solidAt(m, tx, ty)) { const f = WD.nearestFree(id, tx, ty); tx = f.x; ty = f.y; }
    if (WD.solidAt(m, sx, sy)) { const f = WD.nearestFree(id, sx, sy); sx = f.x; sy = f.y; }
    const s = Math.floor(sy * G) * GW + Math.floor(sx * G), t = Math.floor(ty * G) * GW + Math.floor(tx * G);
    if (m.solid[t]) return null;
    const gS = new Map(), came = new Map(), closed = new Set();
    const heap = [], push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let k = i; if (l < heap.length && heap[l][0] < heap[k][0]) k = l; if (r < heap.length && heap[r][0] < heap[k][0]) k = r; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top[1]; };
    const tx0 = t % GW, ty0 = (t / GW) | 0, hf = (n) => { const dx = Math.abs(n % GW - tx0), dy = Math.abs(((n / GW) | 0) - ty0); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
    gS.set(s, 0); push(s, hf(s)); let exp = 0, found = s === t;
    while (heap.length && exp < cap && !found) {
      const n = pop(); if (closed.has(n)) continue; closed.add(n); exp++;
      if (n === t) { found = true; break; }
      const nx = n % GW, ny = (n / GW) | 0, gn = gS.get(n);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const x = nx + dx, y = ny + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const k = y * GW + x; if (m.solid[k] || closed.has(k)) continue;
        if (dx && dy && (m.solid[ny * GW + x] || m.solid[y * GW + nx])) continue;
        const g = gn + (dx && dy ? 1.41 : 1); if (g < (gS.has(k) ? gS.get(k) : 1e9)) { gS.set(k, g); came.set(k, n); push(k, g + hf(k)); }
      }
    }
    if (!found) return null;
    const out = []; let n = t, guard = 0; while (n !== s && guard++ < 8000) { out.push({ x: (n % GW + 0.5) / G, y: (((n / GW) | 0) + 0.5) / G }); n = came.get(n); if (n == null) break; }
    out.reverse();
    return out.filter((p, i) => i % 3 === 2 || i === out.length - 1);
  };
})(window.GK);
