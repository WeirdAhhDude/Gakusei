// Gakusei — the school (光陽学園): a two-floor main building with a rooftop, the gym, the pool, a park with a pond,
// the clubhouse (kendo dojo, art, literature), the courtyard with its fountain, the sports field, the bike lot and the
// front gate. Built from room rectangles: walls get doors where the rooms meet the corridor, furniture comes from the
// room type, and every room is a named SPOT ("2F · Library") so characters always know where they are.
// Maps: '1F' (the grounds + the ground floor), '2F', 'roof'. Coordinates in metres; 1 tile = 1 m, collision grid 0.5 m.
'use strict';
(function (GK) {
  const SM = (GK.schoolMap = {});
  const W = 96, H = 84, PS = 16; // map size (m), pixels per metre
  SM.W = W; SM.H = H; SM.PS = PS;
  const B = { x0: 26, x1: 74, y0: 26, y1: 44, cy0: 34, cy1: 37 }; // the main building & its corridor
  SM.B = B;

  // ---------------------------------------------------------------- the plan
  // a room: [name, type, x0, y0, x1, y1, doors?]  (outer walls included in the rectangle)
  const N = (name, type, x0, x1) => [name, type, x0, B.y0, x1, B.cy0, 'S'];   // north of the corridor, doors at the south wall
  const So = (name, type, x0, x1) => [name, type, x0, B.cy1, x1, B.y1, 'N'];  // south of the corridor
  const FLOORS = {
    '1F': [
      N('Class 1-A', 'class', 26, 36), N('Class 1-B', 'class', 36, 46), N('Class 1-C', 'class', 46, 56), N('Staff room', 'staff', 56, 66), N("Principal's office", 'principal', 66, 74),
      So('West stairs', 'stairs', 26, 30), So("Boys' toilets", 'wcm', 30, 34), So("Girls' toilets", 'wcf', 34, 38), So('Entrance (genkan)', 'genkan', 38, 50), So("Nurse's office", 'nurse', 50, 56), So('Cafeteria', 'cafeteria', 56, 70), So('East stairs', 'stairs', 70, 74),
      ['Corridor', 'hall', 26, B.cy0, 74, B.cy1, ''],
      ['Gym', 'gym', 76, 26, 94, 50, 'W'],
      ['Kendo dojo', 'dojo', 4, 34, 12, 46, 'S'], ['Art club', 'art', 12, 34, 17, 46, 'S'], ['Literature club', 'lit', 17, 34, 22, 46, 'S'],
      ['Pool changing rooms', 'changing', 72, 18, 88, 22, 'S'],
    ],
    '2F': [
      N('Class 2-A', 'class', 26, 36), N('Class 2-B', 'class', 36, 46), N('Class 2-C', 'class', 46, 56), N('Class 3-A', 'class', 56, 66), N('Class 3-B', 'class', 66, 74),
      So('West stairs', 'stairs', 26, 30), So("Boys' toilets", 'wcm', 30, 34), So("Girls' toilets", 'wcf', 34, 38), So('Library', 'library', 38, 52), So('Science lab', 'lab', 52, 60), So('Music room', 'music', 60, 70), So('East stairs', 'stairs', 70, 74),
      ['Corridor', 'hall', 26, B.cy0, 74, B.cy1, ''],
    ],
    roof: [['Roof stairwell', 'hut', 68, 38, 74, 44, 'W']],
  };
  // outdoor areas (no walls), checked after rooms
  const AREAS = {
    '1F': [['Park', 2, 2, 24, 30], ['Pool', 66, 2, 94, 18], ['Courtyard', 26, 46, 74, 62], ['Sports field', 58, 54, 95, 83], ['Bike lot', 3, 50, 22, 62], ['Behind the gym', 88, 50, 95, 54], ['Front gate', 40, 74, 56, 84], ['Front path', 44, 62, 52, 74], ['School grounds', 0, 0, 96, 84]],
    '2F': [['2F', 0, 0, 96, 84]],
    roof: [['Rooftop', 26, 26, 74, 44]],
  };
  // stairs: step on the top of a stairwell to change floors
  SM.PORTALS = [
    { f: '1F', r: [27, 41, 29, 43], to: '2F', at: [28, 39.3], name: 'up to 2F' },
    { f: '1F', r: [71, 41, 73, 43], to: '2F', at: [72, 39.3], name: 'up to 2F' },
    { f: '2F', r: [27, 41, 29, 43], to: '1F', at: [28, 39.3], name: 'down to 1F' },
    { f: '2F', r: [71, 41, 73, 43], to: 'roof', at: [70.6, 41], name: 'up to the roof' },
    { f: 'roof', r: [71, 42, 73, 43], to: '2F', at: [72, 39.3], name: 'down to 2F' },
  ];

  // ---------------------------------------------------------------- build: tiles, walls, furniture, collision
  const T = { void: 0, grass: 1, path: 2, tile: 3, wood: 4, hall: 5, bath: 6, gym: 7, water: 8, deck: 9, track: 10, field: 11, concrete: 12, wall: 13, fence: 14, stairs: 15, mat: 16, sand: 17, roofEdge: 18 };
  SM.T = T;
  const FLOOR_OF = { class: T.wood, staff: T.hall, principal: T.wood, stairs: T.stairs, wcm: T.bath, wcf: T.bath, genkan: T.tile, nurse: T.hall, cafeteria: T.hall, hall: T.hall, gym: T.gym, dojo: T.mat, art: T.wood, lit: T.wood, changing: T.bath, library: T.wood, lab: T.hall, music: T.wood, hut: T.concrete };
  function build(fl) {
    const tiles = new Uint8Array(W * H), obj = [], spots = [];
    const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y * W + x] = t; };
    const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, t); };
    const put = (type, x, y, w = 1, h = 1, o = {}) => obj.push(Object.assign({ type, x, y, w, h, solid: true }, o));
    if (fl === '1F') {
      fill(0, 0, W, H, T.grass);
      fill(26, 46, 74, 62, T.tile);                                    // courtyard
      fill(44, 62, 52, 84, T.path); fill(40, 76, 56, 84, T.path);       // the front path & gate apron
      fill(24, 44, 26, 62, T.path); fill(74, 44, 76, 62, T.path);       // side paths
      fill(74, 34, 76, 38, T.path);                                     // corridor → gym
      fill(3, 50, 22, 62, T.concrete);                                  // bike lot
      fill(22, 38, 26, 42, T.path);                                     // corridor → clubhouse
      fill(66, 2, 94, 18, T.deck); fill(70, 5, 90, 15, T.water);        // the pool
      fill(58, 54, 95, 83, T.field);
      for (let y = 54; y < 83; y++) for (let x = 58; x < 95; x++) { const dx = (x + 0.5 - 76.5) / 17.5, dy = (y + 0.5 - 68.5) / 13.5, r = Math.hypot(dx, dy); if (r > 0.78 && r < 1.0) set(x, y, T.track); }
      fill(88, 50, 95, 54, T.concrete);                                 // behind the gym
      for (let x = 0; x < W; x++) { set(x, 0, T.fence); set(x, H - 1, x >= 40 && x < 56 ? T.path : T.fence); }
      for (let y = 0; y < H; y++) { set(0, y, T.fence); set(W - 1, y, T.fence); }
      for (let x = 66; x < 95; x++) { if (x < 76 || x > 82) set(x, 1, T.fence); } for (let y = 1; y < 18; y++) set(65, y, y === 10 || y === 11 ? T.deck : T.fence);
      fill(8, 10, 16, 16, T.water);                                     // the pond
      fill(4, 4, 22, 5, T.path); fill(12, 5, 13, 30, T.path); fill(4, 20, 22, 21, T.path); fill(12, 30, 13, 34, T.path);
      // trees, benches, a fountain, vending machines, the gate, bike racks
      const trees = [[4, 8], [6, 25], [18, 8], [20, 14], [18, 26], [3, 15], [22, 3], [28, 48], [34, 48], [66, 48], [72, 48], [28, 60], [72, 60], [42, 66], [54, 66], [42, 72], [54, 72], [40, 79], [56, 79], [8, 30], [24, 34]];
      trees.forEach(([x, y], i) => put('tree', x, y, 1, 1, { tall: true, pink: i % 3 !== 2 }));
      [[7, 22], [17, 22], [10, 9], [17, 17], [30, 52], [68, 52], [30, 57], [68, 57], [36, 60], [62, 60]].forEach(([x, y]) => put('bench', x, y, 2, 1));
      put('fountain', 48, 52, 4, 4); put('vending', 26, 45, 1, 1, { col: '#c8202c' }); put('vending', 27, 45, 1, 1, { col: '#2a6ae8' }); put('vending', 73, 45, 1, 1, { col: '#f4f4f4' });
      put('gatepost', 39, 82, 1, 2); put('gatepost', 56, 82, 1, 2);
      for (let x = 5; x < 21; x += 2) put('bikes', x, 52, 1, 3);
      for (let x = 72; x < 90; x += 2) put('lane', x, 5, 0, 10, { solid: false });
      put('dive', 70, 4, 20, 1, { solid: false });
    } else if (fl === '2F') {
      fill(0, 0, W, H, T.void);
    } else {
      fill(0, 0, W, H, T.void); fill(B.x0, B.y0, B.x1, B.y1, T.concrete);
      for (let x = B.x0; x < B.x1; x++) { set(x, B.y0, T.roofEdge); set(x, B.y1 - 1, T.roofEdge); }
      for (let y = B.y0; y < B.y1; y++) { set(B.x0, y, T.roofEdge); set(B.x1 - 1, y, T.roofEdge); }
      put('tank', 30, 28, 5, 4); put('bench', 40, 30, 2, 1); put('bench', 46, 30, 2, 1); put('bench', 40, 40, 2, 1); put('bench', 52, 40, 2, 1); put('vent', 58, 29, 2, 2); put('vent', 62, 29, 2, 2); put('planter', 28, 40, 3, 1); put('planter', 56, 40, 3, 1);
    }
    // rooms: floor, walls, doors, furniture
    const rooms = FLOORS[fl] || [];
    for (const [name, type, x0, y0, x1, y1] of rooms) fill(x0, y0, x1, y1, FLOOR_OF[type] || T.hall);
    const doors = [];
    for (const [name, type, x0, y0, x1, y1, dside] of rooms) {
      if (type === 'hall') continue;
      for (let x = x0; x < x1; x++) { set(x, y0, T.wall); set(x, y1 - 1, T.wall); }
      for (let y = y0; y < y1; y++) { set(x0, y, T.wall); set(x1 - 1, y, T.wall); }
      const w = x1 - x0, hh = y1 - y0;
      if (dside === 'S' || dside === 'N') { const y = dside === 'S' ? y1 - 1 : y0; const xs = w >= 9 ? [x0 + 2, x1 - 3] : [x0 + Math.floor(w / 2)]; xs.forEach((x) => { set(x, y, FLOOR_OF[type]); set(x + (w >= 9 ? 0 : 0), y, FLOOR_OF[type]); doors.push([x, y]); }); }
      if (dside === 'W') { const y = Math.floor((y0 + y1) / 2); set(x0, y, FLOOR_OF[type]); set(x0, y - 1, FLOOR_OF[type]); doors.push([x0, y]); }
      if (type === 'stairs') { // the stairwell opens onto the corridor along its whole width
        for (let x = x0 + 1; x < x1 - 1; x++) set(x, y0, T.stairs);
      }
      furnish(type, x0, y0, x1, y1, put, fl);
    }
    // the building's shell (both floors): corridor ends, the main door
    if (fl === '1F' || fl === '2F') {
      for (let x = B.x0; x < B.x1; x++) { if (tiles[B.cy0 * W + x] === T.hall) { /* corridor */ } }
      for (const y of [B.cy0, B.cy1 - 1, B.cy1]) { /* nothing */ }
      set(B.x0, B.cy0 + 1, fl === '1F' ? T.hall : T.wall); set(B.x0, B.cy0 + 2, fl === '1F' ? T.hall : T.wall); set(B.x0, B.cy0, T.wall);
      set(B.x1 - 1, B.cy0 + 1, fl === '1F' ? T.hall : T.wall); set(B.x1 - 1, B.cy0 + 2, fl === '1F' ? T.hall : T.wall); set(B.x1 - 1, B.cy0, T.wall);
      if (fl === '1F') { for (let x = 42; x < 46; x++) set(x, B.y1 - 1, T.tile); } // the main door
      for (let x = B.x0; x < B.x1; x++) { if (tiles[(B.cy0 - 0) * W + x] === T.hall && false) set(x, B.cy0, T.wall); }
    }
    // the clubhouse and gym paths connect
    if (fl === '1F') { set(22, 39, T.path); set(22, 40, T.path); }
    // collision grid (0.5 m)
    const G = 2, GW = W * G, GH = H * G, solid = new Uint8Array(GW * GH);
    const blockT = new Set([T.void, T.wall, T.fence, T.water, T.roofEdge]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (blockT.has(tiles[y * W + x])) for (let k = 0; k < 4; k++) solid[(y * G + (k >> 1)) * GW + x * G + (k & 1)] = 1;
    for (const o of obj) if (o.solid) { const cx0 = Math.floor(o.x * G), cy0 = Math.floor(o.y * G), cx1 = Math.ceil((o.x + o.w) * G), cy1 = Math.ceil((o.y + o.h) * G); for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) if (x >= 0 && y >= 0 && x < GW && y < GH) solid[y * GW + x] = 1; }
    for (const p of SM.PORTALS.filter((q) => q.f === fl)) { const [x0, y0, x1, y1] = p.r; for (let y = y0 * G; y < y1 * G; y++) for (let x = x0 * G; x < x1 * G; x++) solid[y * GW + x] = 0; }
    // spots
    for (const [name, type, x0, y0, x1, y1] of rooms) spots.push({ name, type, x0, y0, x1, y1 });
    for (const [name, x0, y0, x1, y1] of AREAS[fl] || []) spots.push({ name, type: 'area', x0, y0, x1, y1 });
    return { fl, tiles, obj, spots, solid, GW, GH, G, doors };
  }

  // furniture by room type (desks in rows, toilets in stalls, beds behind curtains…)
  function furnish(type, x0, y0, x1, y1, put, fl) {
    const ix0 = x0 + 1, iy0 = y0 + 1, ix1 = x1 - 1, iy1 = y1 - 1, w = ix1 - ix0, hh = iy1 - iy0;
    switch (type) {
      case 'class': {
        put('board', ix0 + 2, iy0, w - 4, 0.4, { solid: false });
        put('tdesk', ix0 + Math.floor(w / 2) - 1, iy0 + 1, 2, 0.8);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) put('desk', ix0 + 0.6 + c * 2.1, iy0 + 2.4 + r * 1.5, 0.9, 0.7, { seat: true });
        put('lockers', ix0, iy1 - 0.6, w, 0.6);
        break;
      }
      case 'staff': for (let i = 0; i < 4; i++) { put('desk', ix0 + 1 + i * 2, iy0 + 2, 1.6, 0.8); put('desk', ix0 + 1 + i * 2, iy0 + 3, 1.6, 0.8); } put('shelf', ix0, iy0, w, 0.6); put('coffee', ix1 - 1, iy1 - 1, 1, 1); break;
      case 'principal': put('bigdesk', ix0 + 2, iy0 + 1, 2.5, 1); put('sofa', ix0 + 1, iy0 + 4, 2.5, 0.8); put('sofa', ix0 + 1, iy0 + 5.6, 2.5, 0.8); put('trophy', ix1 - 1, iy0, 1, 3); put('flag', ix0, iy0, 0.6, 0.6, { solid: false }); break;
      case 'wcm': for (let i = 0; i < 2; i++) put('stall', ix0 + i * 1.2, iy0 + 2.5, 1.1, 2.5, { col: '#8ab0d8' }); put('urinal', ix1 - 0.6, iy0 + 2, 0.5, 0.5); put('urinal', ix1 - 0.6, iy0 + 3.2, 0.5, 0.5); put('sink', ix0, iy0 + 0.4, 1, 0.6); break;
      case 'wcf': for (let i = 0; i < 2; i++) put('stall', ix0 + i * 1.2, iy0 + 2.5, 1.1, 2.5, { col: '#e8a0b8' }); put('sink', ix0, iy0 + 0.4, 1, 0.6); put('mirror', ix0 + 1.1, iy0 + 0.2, 1, 0.3, { solid: false }); break;
      case 'genkan': for (let i = 0; i < 4; i++) put('getabako', ix0 + 1 + i * 2.6, iy0 + 1.5, 1.8, 0.6); put('umbrella', ix1 - 1, iy0, 0.8, 0.8); put('notice', ix0, iy0, 2, 0.3, { solid: false }); break;
      case 'nurse': for (let i = 0; i < 2; i++) put('bed', ix0 + 0.3 + i * 2.3, iy0 + 1, 1.2, 2.2); put('curtain', ix0 + 1.7, iy0 + 0.6, 0.2, 3, { solid: false }); put('desk', ix1 - 1.6, iy1 - 1.2, 1.4, 0.8); put('cabinet', ix1 - 0.7, iy0, 0.6, 1.8); break;
      case 'cafeteria': for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) put('table', ix0 + 0.8 + c * 4, iy0 + 1.2 + r * 2.4, 3, 0.9); put('counter', ix0, iy0, w, 0.7); put('vending', ix1 - 1, iy1 - 1, 0.9, 0.8, { col: '#e8b830' }); break;
      case 'stairs': put('steps', ix0, iy0 + 1, w, hh - 1, { solid: false, dir: fl }); break;
      case 'gym': put('court', ix0 + 1, iy0 + 1, w - 2, hh - 2, { solid: false }); put('hoopN', ix0 + w / 2 - 1, iy0 + 0.3, 2, 0.6); put('hoopS', ix0 + w / 2 - 1, iy1 - 0.9, 2, 0.6); put('bleach', ix1 - 1.4, iy0 + 4, 1.2, hh - 8); put('stage', ix0, iy0, 3, 3); break;
      case 'dojo': put('kamiza', ix0 + 2, iy0, 4, 0.6); put('rack', ix0, iy0 + 2, 0.5, 4); break;
      case 'art': put('easel', ix0 + 0.5, iy0 + 1.5, 0.8, 0.8); put('easel', ix0 + 2.2, iy0 + 1.5, 0.8, 0.8); put('easel', ix0 + 1.4, iy0 + 4.5, 0.8, 0.8); put('table', ix0, iy1 - 2, w, 0.9); break;
      case 'lit': put('shelf', ix0, iy0, w, 0.6); put('table', ix0 + 0.5, iy0 + 3, w - 1, 1.2); put('kettle', ix1 - 0.8, iy1 - 1, 0.6, 0.6); break;
      case 'changing': for (let i = 0; i < 6; i++) put('lockers', ix0 + i * 2.4, iy0, 1.6, 0.6); put('wallmid', ix0 + w / 2, iy0, 0.3, hh, { col: '#c8c0b8' }); break;
      case 'library': for (let i = 0; i < 4; i++) put('shelf', ix0 + 0.5 + i * 2.6, iy0, 1.8, 2.2); put('table', ix0 + 1, iy1 - 1.6, 4, 1); put('table', ix0 + 6.5, iy1 - 1.6, 4, 1); put('counter', ix1 - 1, iy0 + 1, 1, 3); break;
      case 'lab': for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) put('bench2', ix0 + 0.5 + c * 3.2, iy0 + 1 + r * 2.4, 2.4, 1.1); put('skeleton', ix1 - 0.8, iy0, 0.7, 0.7); break;
      case 'music': put('piano', ix0 + 0.5, iy0 + 0.4, 2.4, 1.2); for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) put('chair', ix0 + 3.5 + c * 1.4, iy0 + 2.5 + r * 1.6, 0.6, 0.6); put('drums', ix1 - 1.6, iy0 + 0.4, 1.4, 1.2); break;
      case 'hut': put('door', ix0 - 1, iy0 + 2, 1, 2, { solid: false }); break;
    }
  }

  // ---------------------------------------------------------------- drawing (prerendered once per floor)
  const rnd = GK.seeded(42);
  const hash = (a, b) => { let h0 = (a * 374761393 + b * 668265263) | 0; h0 = (h0 ^ (h0 >>> 13)) * 1274126177 | 0; return ((h0 ^ (h0 >>> 16)) >>> 0) / 4294967296; };
  const TCOL = { [T.grass]: '#5f8f3e', [T.path]: '#c8b89a', [T.tile]: '#cfc6b4', [T.wood]: '#c8945a', [T.hall]: '#d6cebc', [T.bath]: '#dfe8ee', [T.gym]: '#d29a5e', [T.water]: '#3a8ad8', [T.deck]: '#d8d4cc', [T.track]: '#c85a3a', [T.field]: '#4f8f3a', [T.concrete]: '#a4a4a0', [T.stairs]: '#bcb4a4', [T.mat]: '#c8c08a', [T.sand]: '#d8c088', [T.void]: '#20232a', [T.roofEdge]: '#7a7a78' };
  function drawFloor(m) {
    const [c, x] = GK.sprites.mk(W * PS, H * PS);
    const at = (tx, ty) => m.tiles[ty * W + tx];
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const t = at(tx, ty), X = tx * PS, Y = ty * PS;
      if (t === T.wall || t === T.fence) continue;
      x.fillStyle = TCOL[t] || '#888'; x.fillRect(X, Y, PS, PS);
      const n0 = hash(tx, ty), n1 = hash(tx + 31, ty * 7);
      switch (t) {
        case T.grass: case T.field: {
          // patches of lighter/darker green, blades, and now and then a little flower
          x.fillStyle = n0 < 0.33 ? 'rgba(40,80,20,0.16)' : n0 > 0.7 ? 'rgba(170,210,100,0.14)' : 'rgba(0,0,0,0)'; x.fillRect(X, Y, PS, PS);
          for (let k = 0; k < 9; k++) { const bx = X + Math.floor(rnd() * 15), by = Y + Math.floor(rnd() * 14); x.fillStyle = rnd() < 0.55 ? 'rgba(25,60,15,0.35)' : 'rgba(160,215,95,0.35)'; x.fillRect(bx, by, 1, 2); }
          if (t === T.grass && n1 > 0.93) { const fc = ['#ffffff', '#ffe27a', '#f8a8c8', '#c8a8ff'][Math.floor(n0 * 4)]; x.fillStyle = fc; x.fillRect(X + 5 + Math.floor(n0 * 6), Y + 6 + Math.floor(n1 * 4), 2, 2); x.fillStyle = '#e8b830'; x.fillRect(X + 5 + Math.floor(n0 * 6), Y + 6 + Math.floor(n1 * 4), 1, 1); }
          break;
        }
        case T.path: { // paving slabs
          const off = (ty % 2) * 8; x.fillStyle = 'rgba(90,70,40,0.28)'; x.fillRect(X, Y + PS - 1, PS, 1); x.fillRect(X + ((off + 0) % PS), Y, 1, PS);
          x.fillStyle = n0 > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'; x.fillRect(X + 1, Y, PS - 2, PS - 1);
          if (n1 > 0.85) { x.fillStyle = 'rgba(80,70,60,0.35)'; x.fillRect(X + Math.floor(n0 * 12) + 2, Y + Math.floor(n1 * 10) + 2, 1, 1); }
          break;
        }
        case T.wood: case T.gym: { // planks: 4 px boards, staggered joints, tone per board
          for (let k = 0; k < 4; k++) { const bn = hash(tx * 3 + k, ty * 13 + k); x.fillStyle = bn > 0.6 ? 'rgba(255,230,190,0.10)' : bn < 0.3 ? 'rgba(70,35,10,0.10)' : 'rgba(0,0,0,0)'; x.fillRect(X, Y + k * 4, PS, 4); x.fillStyle = 'rgba(80,40,15,0.32)'; x.fillRect(X, Y + k * 4 + 3, PS, 1); if ((tx + k * 3 + ty) % 4 === 0) x.fillRect(X + Math.floor(bn * 14), Y + k * 4, 1, 3); }
          x.fillStyle = 'rgba(255,255,255,0.07)'; x.fillRect(X + 2, Y + 1, 5, 1);
          break;
        }
        case T.hall: { // polished floor: a soft tile grid and window light
          x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(X, Y, PS, 1); x.fillRect(X, Y, 1, PS);
          x.fillStyle = 'rgba(255,255,255,0.16)'; if ((tx + ty) % 2) x.fillRect(X + 1, Y + 1, PS - 2, PS - 2);
          x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(X + 3, Y + 3, 5, 1); x.fillRect(X + 3, Y + 4, 2, 1);
          break;
        }
        case T.tile: case T.deck: x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(X, Y, PS, 1); x.fillRect(X, Y, 1, PS); x.fillRect(X + 8, Y, 1, PS); x.fillRect(X, Y + 8, PS, 1); break;
        case T.bath: x.fillStyle = 'rgba(80,110,130,0.18)'; for (let k = 0; k < PS; k += 4) { x.fillRect(X + k, Y, 1, PS); x.fillRect(X, Y + k, PS, 1); } break;
        case T.water: x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(X + ((tx * 3 + ty) % 12), Y + 4, 4, 1); x.fillStyle = 'rgba(0,40,100,0.2)'; x.fillRect(X, Y + 12, PS, 2); break;
        case T.track: x.fillStyle = 'rgba(255,255,255,0.35)'; if ((tx + ty) % 3 === 0) x.fillRect(X, Y + 7, PS, 1); break;
        case T.concrete: case T.roofEdge: x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(X + Math.floor(rnd() * 14), Y + Math.floor(rnd() * 14), 2, 2); if (t === T.roofEdge) { x.fillStyle = '#5a5a58'; x.fillRect(X, Y, PS, PS); x.fillStyle = '#8a9a8a'; for (let k = 0; k < PS; k += 3) x.fillRect(X + k, Y, 1, PS); } break;
        case T.stairs: x.fillStyle = 'rgba(0,0,0,0.22)'; for (let k = 2; k < PS; k += 4) x.fillRect(X, Y + k, PS, 1); x.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 3; k < PS; k += 4) x.fillRect(X, Y + k, PS, 1); break;
        case T.mat: x.fillStyle = 'rgba(80,90,30,0.3)'; x.fillRect(X, Y, PS, 1); x.fillRect(X + (ty % 2 ? 8 : 0), Y, 1, PS); break;
        case T.void: if (m.fl !== '1F') { x.fillStyle = 'rgba(255,255,255,0.03)'; if ((tx + ty) % 2) x.fillRect(X, Y, PS, PS); } break;
      }
    }
    // the 2F footprint below shows the roof of the gym etc. darker; the main building gets a shadow
    // walls: a light top with a front face on the south side (it reads as height), windows on the outside
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const t = at(tx, ty); if (t !== T.wall && t !== T.fence) continue;
      const X = tx * PS, Y = ty * PS, below = ty + 1 < H ? at(tx, ty + 1) : T.void;
      if (t === T.fence) { x.fillStyle = '#3a4a3a'; x.fillRect(X, Y + 4, PS, 2); x.fillRect(X, Y + 10, PS, 1); for (let k = 0; k < PS; k += 4) x.fillRect(X + k, Y + 2, 1, 12); continue; }
      x.fillStyle = '#ebe5da'; x.fillRect(X, Y, PS, PS);
      x.fillStyle = '#f6f2ea'; x.fillRect(X, Y + 1, PS, 2); // the lit top edge
      x.fillStyle = '#c9c0b2'; x.fillRect(X, Y + PS - 4, PS, 4);
      if (below !== T.wall && below !== T.void) { x.fillStyle = '#b2a796'; x.fillRect(X, Y + PS - 6, PS, 6); x.fillStyle = '#8e8474'; x.fillRect(X, Y + PS - 2, PS, 2); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(X, Y + PS - 6, PS, 1); }
      x.fillStyle = 'rgba(40,30,20,0.35)'; x.fillRect(X, Y, PS, 1);
      const outside = (ty === B.y0 || ty === B.y1 - 1 || tx === B.x0 || tx === B.x1 - 1) && tx >= B.x0 && tx < B.x1 && ty >= B.y0 && ty < B.y1;
      if (outside && (tx + ty) % 3 === 0 && (ty === B.y0 || ty === B.y1 - 1)) { // windows: frame, glass, a reflection, curtains
        x.fillStyle = '#7a7268'; x.fillRect(X + 2, Y + 2, PS - 4, 9); x.fillStyle = '#6aa0c8'; x.fillRect(X + 3, Y + 3, PS - 6, 7); x.fillStyle = '#c8e4f4'; x.fillRect(X + 3, Y + 3, PS - 6, 2); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(X + 4, Y + 5, 1, 3);
        x.fillStyle = '#e8e0c8'; x.fillRect(X + 3, Y + 3, 2, 7); x.fillRect(X + PS - 5, Y + 3, 2, 7); x.fillStyle = '#7a7268'; x.fillRect(X + PS / 2, Y + 3, 1, 7);
      }
    }
    // soft shadows: walls throw a shadow onto the floor just below them, and darken the edges beside them
    for (let ty = 1; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const t = at(tx, ty); if (t === T.wall || t === T.fence || t === T.void) continue;
      const X = tx * PS, Y = ty * PS;
      if (at(tx, ty - 1) === T.wall) { x.fillStyle = 'rgba(20,10,0,0.22)'; x.fillRect(X, Y, PS, 3); x.fillStyle = 'rgba(20,10,0,0.1)'; x.fillRect(X, Y + 3, PS, 3); }
      if (tx > 0 && at(tx - 1, ty) === T.wall) { x.fillStyle = 'rgba(20,10,0,0.14)'; x.fillRect(X, Y, 2, PS); }
      if (tx < W - 1 && at(tx + 1, ty) === T.wall) { x.fillStyle = 'rgba(20,10,0,0.1)'; x.fillRect(X + PS - 2, Y, 2, PS); }
      if (t === T.grass) { // a darker lip where the lawn meets a path
        const edge = (a) => a === T.path || a === T.tile || a === T.concrete || a === T.track;
        x.fillStyle = 'rgba(30,60,15,0.4)';
        if (edge(at(tx, ty - 1))) x.fillRect(X, Y, PS, 1); if (ty + 1 < H && edge(at(tx, ty + 1))) x.fillRect(X, Y + PS - 1, PS, 1);
        if (tx > 0 && edge(at(tx - 1, ty))) x.fillRect(X, Y, 1, PS); if (tx + 1 < W && edge(at(tx + 1, ty))) x.fillRect(X + PS - 1, Y, 1, PS);
      }
    }
    // furniture
    for (const o of m.obj) drawObj(x, o, m);
    // labels on the floor at doors (room names, tiny)
    x.font = 'bold 7px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const sp of m.spots) if (sp.type !== 'area' && sp.type !== 'hall') { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillText(sp.name.toUpperCase(), ((sp.x0 + sp.x1) / 2) * PS, (sp.y0 + 1.5) * PS); }
    return c;
  }
  const rr = (x, X, Y, w, h, col, edge) => { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(Math.round(X) + 1, Math.round(Y) + 2, Math.round(w) + 2, Math.round(h) + 2); x.fillStyle = edge || 'rgba(0,0,0,0.45)'; x.fillRect(Math.round(X) - 1, Math.round(Y) - 1, Math.round(w) + 2, Math.round(h) + 2); x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
  function drawObj(x, o, m) {
    const X = o.x * PS, Y = o.y * PS, w = o.w * PS, h = o.h * PS;
    switch (o.type) {
      case 'tree': break; // drawn live (canopies overlap people)
      case 'bench': rr(x, X, Y + 4, w, 6, '#a87848'); x.fillStyle = '#7a5430'; x.fillRect(X, Y + 6, w, 1); x.fillRect(X + 2, Y + 10, 2, 4); x.fillRect(X + w - 4, Y + 10, 2, 4); break;
      case 'fountain': x.fillStyle = '#b8b4ac'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, w / 2, 0, 7); x.fill(); x.fillStyle = '#4a9ae8'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, w / 2 - 5, 0, 7); x.fill(); x.fillStyle = '#d8d4cc'; x.beginPath(); x.arc(X + w / 2, Y + h / 2, 6, 0, 7); x.fill(); x.fillStyle = '#c8e8ff'; x.fillRect(X + w / 2 - 1, Y + h / 2 - 6, 2, 6); break;
      case 'vending': rr(x, X + 1, Y, w - 2, h, o.col || '#c8202c'); x.fillStyle = '#e8f4ff'; x.fillRect(X + 3, Y + 2, w - 6, 6); x.fillStyle = '#222'; x.fillRect(X + 3, Y + h - 4, w - 6, 2); break;
      case 'gatepost': rr(x, X, Y, w, h, '#8a8a84'); break;
      case 'bikes': x.fillStyle = '#7a7a80'; x.fillRect(X + 7, Y, 2, h); for (let k = 0; k < 3; k++) { x.strokeStyle = '#2a2a30'; x.beginPath(); x.arc(X + 8, Y + 8 + k * 16, 5, 0, 7); x.stroke(); } break;
      case 'lane': x.fillStyle = 'rgba(255,255,255,0.6)'; for (let k = 0; k < h; k += 4) { x.fillStyle = (k / 4) % 2 ? '#e8202c' : '#ffffff'; x.fillRect(X, Y + k, 1, 2); } break;
      case 'dive': for (let k = 0; k < w; k += 32) rr(x, X + k + 8, Y + 4, 10, 8, '#e8e4dc'); break;
      case 'board': x.fillStyle = '#1a4a2a'; x.fillRect(X, Y, w, 6); x.fillStyle = '#8a6a3a'; x.fillRect(X, Y + 6, w, 1); x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(X + 8, Y + 2, 12, 1); x.fillRect(X + 24, Y + 3, 8, 1); break;
      case 'tdesk': rr(x, X, Y, w, h, '#a87848'); break;
      case 'desk': rr(x, X, Y, w, h * 0.7, '#d8b888'); x.fillStyle = '#8a8a90'; x.fillRect(X + 2, Y + h * 0.7, 2, 4); x.fillStyle = '#6a6a70'; x.fillRect(X + 3, Y + h * 0.7 + 4, w - 6, 3); break;
      case 'lockers': rr(x, X, Y, w, h, '#8a9aa8'); x.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < w; k += 5) x.fillRect(X + k, Y, 1, h); break;
      case 'shelf': rr(x, X, Y, w, h, '#7a5430'); for (let k = 2; k < w - 2; k += 3) { x.fillStyle = ['#c8202c', '#2a6ae8', '#e8b830', '#3aa86a', '#e8e4dc'][(k / 3 | 0) % 5]; x.fillRect(X + k, Y + 2, 2, Math.max(4, h - 4)); } break;
      case 'coffee': rr(x, X + 3, Y + 3, 10, 10, '#4a4a4a'); break;
      case 'bigdesk': rr(x, X, Y, w, h, '#6a4020'); x.fillStyle = '#2a6a3a'; x.fillRect(X + 4, Y + 3, w - 8, h - 6); break;
      case 'sofa': rr(x, X, Y, w, h, '#7a2a30'); break;
      case 'trophy': rr(x, X, Y, w, h, '#5a3a20'); for (let k = 4; k < h; k += 10) { x.fillStyle = '#e8c040'; x.fillRect(X + 5, Y + k, 6, 6); } break;
      case 'flag': x.fillStyle = '#fff'; x.fillRect(X, Y, 10, 7); x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + 5, Y + 3.5, 2, 0, 7); x.fill(); break;
      case 'stall': rr(x, X, Y, w, h, o.col, 'rgba(0,0,0,0.35)'); x.fillStyle = '#f4f4f4'; x.fillRect(X + 4, Y + 6, w - 8, 10); break;
      case 'urinal': rr(x, X, Y, w, h, '#f4f4f4'); break;
      case 'sink': rr(x, X, Y, w, h, '#e8eef4'); x.fillStyle = '#9ab'; x.fillRect(X + 5, Y + 2, 6, 3); break;
      case 'mirror': x.fillStyle = '#c8e4f4'; x.fillRect(X, Y, w, 4); break;
      case 'getabako': rr(x, X, Y, w, h, '#b8a888'); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < w; k += 4) x.fillRect(X + k, Y, 1, h); break;
      case 'umbrella': x.fillStyle = '#2a6ae8'; x.fillRect(X + 3, Y + 2, 3, 10); x.fillStyle = '#c8202c'; x.fillRect(X + 8, Y + 3, 3, 9); break;
      case 'notice': x.fillStyle = '#8a6a3a'; x.fillRect(X, Y, w, 4); x.fillStyle = '#fff'; x.fillRect(X + 3, Y, 5, 4); x.fillRect(X + 12, Y, 6, 4); break;
      case 'bed': rr(x, X, Y, w, h, '#f4f4f0'); x.fillStyle = '#c8d8e8'; x.fillRect(X + 2, Y + 2, w - 4, 7); break;
      case 'curtain': x.fillStyle = 'rgba(150,210,170,0.8)'; x.fillRect(X, Y, 3, h); break;
      case 'cabinet': rr(x, X, Y, w, h, '#e8e8ec'); x.fillStyle = '#c8202c'; x.fillRect(X + 3, Y + 4, 4, 4); break;
      case 'table': rr(x, X, Y, w, h, '#d8c8a8'); break;
      case 'counter': rr(x, X, Y, w, h, '#9a9a98'); x.fillStyle = '#e8e4dc'; x.fillRect(X, Y, w, 3); break;
      case 'steps': break;
      case 'court': x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1; x.strokeRect(X + 0.5, Y + 0.5, w, h); x.beginPath(); x.moveTo(X, Y + h / 2); x.lineTo(X + w, Y + h / 2); x.stroke(); x.beginPath(); x.arc(X + w / 2, Y + h / 2, 28, 0, 7); x.stroke(); x.fillStyle = 'rgba(184,35,47,0.45)'; x.fillRect(X + w / 2 - 38, Y, 76, 92); x.fillRect(X + w / 2 - 38, Y + h - 92, 76, 92); break;
      case 'hoopN': case 'hoopS': rr(x, X, Y, w, h, '#e8eef4'); x.strokeStyle = '#ee6a22'; x.beginPath(); x.arc(X + w / 2, o.type === 'hoopN' ? Y + h + 5 : Y - 5, 5, 0, 7); x.stroke(); break;
      case 'bleach': rr(x, X, Y, w, h, '#6a5040'); for (let k = 0; k < h; k += 6) { x.fillStyle = '#8a6a50'; x.fillRect(X, Y + k, w, 2); } break;
      case 'stage': rr(x, X, Y, w, h, '#7a3a30'); x.fillStyle = '#b82a30'; x.fillRect(X, Y, w, 6); break;
      case 'kamiza': rr(x, X, Y, w, h, '#6a4020'); x.fillStyle = '#e8e4dc'; x.fillRect(X + w / 2 - 6, Y + 2, 12, 5); break;
      case 'rack': rr(x, X, Y, w, h, '#5a3a20'); x.fillStyle = '#c8b888'; for (let k = 4; k < h; k += 8) x.fillRect(X + 1, Y + k, 6, 2); break;
      case 'easel': x.fillStyle = '#8a6a3a'; x.fillRect(X + 6, Y, 2, h); x.fillStyle = '#fff'; x.fillRect(X + 2, Y + 1, 10, 8); x.fillStyle = ['#e8202c', '#2a6ae8', '#3aa86a'][Math.floor(X) % 3]; x.fillRect(X + 4, Y + 3, 5, 3); break;
      case 'kettle': rr(x, X, Y, w, h, '#c8c8c8'); break;
      case 'wallmid': x.fillStyle = o.col; x.fillRect(X, Y, 4, h); break;
      case 'bench2': rr(x, X, Y, w, h, '#2a2a30'); x.fillStyle = '#c8c8c8'; x.fillRect(X + 4, Y + 4, 6, 4); x.fillRect(X + w - 10, Y + 4, 6, 4); break;
      case 'skeleton': x.fillStyle = '#f4f0e4'; x.fillRect(X + 4, Y, 4, 4); x.fillRect(X + 5, Y + 4, 2, 6); x.fillRect(X + 2, Y + 5, 8, 1); break;
      case 'piano': rr(x, X, Y, w, h, '#151515'); x.fillStyle = '#f4f4f4'; x.fillRect(X + 2, Y + h - 6, w - 4, 4); x.fillStyle = '#151515'; for (let k = 4; k < w - 4; k += 4) x.fillRect(X + k, Y + h - 6, 1, 3); break;
      case 'chair': rr(x, X, Y, w, h, '#6a6a72'); break;
      case 'drums': x.fillStyle = '#c8202c'; x.beginPath(); x.arc(X + 8, Y + 10, 7, 0, 7); x.fill(); x.fillStyle = '#e8e8e8'; x.beginPath(); x.arc(X + 20, Y + 6, 5, 0, 7); x.fill(); break;
      case 'tank': rr(x, X, Y, w, h, '#b8bcc0'); x.fillStyle = '#9aa0a4'; for (let k = 0; k < w; k += 6) x.fillRect(X + k, Y, 2, h); x.fillStyle = '#5a6066'; x.fillRect(X + 4, Y + h, 3, 6); x.fillRect(X + w - 7, Y + h, 3, 6); break;
      case 'vent': rr(x, X, Y, w, h, '#8a8e92'); x.fillStyle = '#5a5e62'; for (let k = 3; k < h; k += 4) x.fillRect(X + 2, Y + k, w - 4, 1); break;
      case 'planter': rr(x, X, Y, w, h, '#7a5a3a'); x.fillStyle = '#3a8a3a'; for (let k = 2; k < w; k += 5) x.fillRect(X + k, Y - 3, 4, 5); break;
      case 'door': x.fillStyle = '#6a7078'; x.fillRect(X + 4, Y, 6, h); break;
    }
  }
  SM.drawTree = function (x, o, sx, sy) { // a live tree: trunk + canopy (pink sakura or green)
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(sx + 8, sy + 14, 14, 6, 0, 0, 7); x.fill();
    x.fillStyle = '#6a4a2a'; x.fillRect(sx + 6, sy - 4, 5, 18);
    const c1 = o.pink ? '#f0a8c0' : '#3f8a3a', c2 = o.pink ? '#f8c8d8' : '#5aa84a', c3 = o.pink ? '#d8809a' : '#2f6a2a', c0 = o.pink ? '#a85a70' : '#1f4a1f';
    x.fillStyle = '#4a321c'; x.fillRect(sx + 6, sy - 4, 1, 18); x.fillStyle = '#8a6a44'; x.fillRect(sx + 9, sy - 2, 1, 14);
    const blobs = [[8, -12, 16], [-2, -10, 9], [18, -9, 9], [8, -24, 10], [0, -20, 8], [16, -20, 8]];
    x.fillStyle = c0; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(sx + bx, sy + by, r + 1, 0, 7); x.fill(); }
    x.fillStyle = c3; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(sx + bx, sy + by, r, 0, 7); x.fill(); }
    x.fillStyle = c1; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(sx + bx - 2, sy + by - 2, r * 0.72, 0, 7); x.fill(); }
    x.fillStyle = c2; x.beginPath(); x.arc(sx + 2, sy - 22, 5, 0, 7); x.fill(); x.beginPath(); x.arc(sx + 12, sy - 15, 4, 0, 7); x.fill(); x.beginPath(); x.arc(sx - 3, sy - 12, 3, 0, 7); x.fill();
    if (o.pink) { x.fillStyle = '#fff0f4'; for (let k = 0; k < 6; k++) x.fillRect(sx - 4 + ((k * 7 + o.x * 3) % 22), sy - 26 + ((k * 5 + o.y * 3) % 20), 1, 1); }
  };

  // ---------------------------------------------------------------- public helpers
  SM.maps = {};
  SM.get = function (fl) { let m = SM.maps[fl]; if (!m) { m = SM.maps[fl] = build(fl); m.img = drawFloor(m); } return m; };
  SM.solidAt = (m, x, y) => { const gx = Math.floor(x * m.G), gy = Math.floor(y * m.G); return gx < 0 || gy < 0 || gx >= m.GW || gy >= m.GH || m.solid[gy * m.GW + gx] === 1; };
  SM.spotAt = function (fl, x, y) {
    const m = SM.get(fl);
    for (const s of m.spots) if (s.type !== 'area' && x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) return (fl === 'roof' ? '' : fl + ' · ') + s.name;
    for (const s of m.spots) if (s.type === 'area' && x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) return s.name;
    return fl;
  };
  SM.roomsOf = (fl, type) => SM.get(fl).spots.filter((s) => s.type === type);
  SM.findRoom = (name) => { for (const fl of ['1F', '2F', 'roof']) { const s = SM.get(fl).spots.find((q) => q.name === name); if (s) return { fl, s }; } return null; };
  SM.portalAt = (fl, x, y) => SM.PORTALS.find((p) => p.f === fl && x >= p.r[0] && x < p.r[2] && y >= p.r[1] && y < p.r[3]);
  // a free point somewhere inside a rectangle (for students to stand on)
  SM.freePoint = function (fl, x0, y0, x1, y1, tries = 40) {
    const m = SM.get(fl);
    for (let i = 0; i < tries; i++) { const x = GK.rand(x0 + 1.2, x1 - 1.2), y = GK.rand(y0 + 1.2, y1 - 1.2); if (!SM.solidAt(m, x, y) && !SM.solidAt(m, x + 0.3, y) && !SM.solidAt(m, x - 0.3, y)) return { x, y }; }
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  };
  // A* on the 0.5 m grid (8-way), with a node cap so it can never hang
  SM.path = function (fl, sx, sy, tx, ty) {
    const m = SM.get(fl), G = m.G, GW = m.GW, GH = m.GH;
    const s = Math.floor(sy * G) * GW + Math.floor(sx * G), t = Math.floor(ty * G) * GW + Math.floor(tx * G);
    if (m.solid[t]) return null;
    const gS = new Float32Array(GW * GH).fill(1e9), came = new Int32Array(GW * GH).fill(-1), closed = new Uint8Array(GW * GH);
    const heap = [], push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let k = i; if (l < heap.length && heap[l][0] < heap[k][0]) k = l; if (r < heap.length && heap[r][0] < heap[k][0]) k = r; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top[1]; };
    const tx0 = t % GW, ty0 = (t / GW) | 0, hfun = (n) => { const dx = Math.abs(n % GW - tx0), dy = Math.abs(((n / GW) | 0) - ty0); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
    gS[s] = 0; push(s, hfun(s));
    let exp = 0;
    while (heap.length && exp < 20000) {
      const n = pop(); if (closed[n]) continue; closed[n] = 1; exp++;
      if (n === t) break;
      const nx = n % GW, ny = (n / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const x = nx + dx, y = ny + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const k = y * GW + x; if (m.solid[k] || closed[k]) continue;
        if (dx && dy && (m.solid[ny * GW + x] || m.solid[y * GW + nx])) continue; // no corner cutting
        const g = gS[n] + (dx && dy ? 1.41 : 1); if (g < gS[k]) { gS[k] = g; came[k] = n; push(k, g + hfun(k)); }
      }
    }
    if (came[t] < 0 && s !== t) return null;
    const out = []; let n = t, guard = 0; while (n !== s && n >= 0 && guard++ < 5000) { out.push({ x: (n % GW + 0.5) / G, y: (((n / GW) | 0) + 0.5) / G }); n = came[n]; }
    out.reverse();
    // thin the path: keep every 3rd point + the end
    return out.filter((p, i) => i % 3 === 2 || i === out.length - 1);
  };
})(window.GK);
